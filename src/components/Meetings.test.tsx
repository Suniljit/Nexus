// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Meetings } from "@/components/Meetings";

const at = (hour: number) => new Date(2027, 0, 4, hour).getTime();
const meeting = (id: string, calendarId: string, hour: number) => ({
  id,
  calendarId,
  title: id,
  start: at(hour),
  end: at(hour + 1),
  allDay: false,
  location: "",
  notes: "",
});
const ok = {
  status: "ok",
  calendars: [
    { id: "work", title: "Work", color: "#2460c8" },
    { id: "home", title: "Home", color: "#3fa34d" },
  ],
  events: [
    { ...meeting("Review", "work", 11), notes: "Bring the draft" },
    meeting("Stand-up", "work", 9),
    meeting("Dentist", "home", 15),
  ],
};

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(() => {
  cleanup();
  delete window.nexusCalendar;
});

function fake(...replies: unknown[]) {
  const read = vi.fn<(day: string, request: boolean) => Promise<string>>();
  for (const reply of replies) {
    read.mockResolvedValueOnce(JSON.stringify(reply));
  }
  window.nexusCalendar = { read, openSettings: vi.fn() };
  return read;
}

const titles = () =>
  screen.getAllByRole("listitem").map((row) => row.textContent);

test("shows nothing in the web app", () => {
  const { container } = render(<Meetings day="2027-01-04" />);
  expect(container.innerHTML).toBe("");
});

test("asks for access only when the button is pressed", async () => {
  const read = fake({ status: "not-asked" }, ok);
  render(<Meetings day="2027-01-04" />);
  const button = await screen.findByRole("button", {
    name: "Show meetings from Apple Calendar",
  });
  expect(read).toHaveBeenLastCalledWith("2027-01-04", false);

  fireEvent.click(button);
  expect(read).toHaveBeenLastCalledWith("2027-01-04", true);
  expect(await screen.findByText("Stand-up")).toBeDefined();
});

test("lists meetings by time, with notes on request", async () => {
  fake(ok);
  render(<Meetings day="2027-01-04" />);
  await screen.findByText("Stand-up");
  expect(titles()).toEqual([
    "09:00 to 10:00Stand-up ",
    "11:00 to 12:00Review ",
    "15:00 to 16:00Dentist ",
  ]);

  expect(screen.queryByText("Bring the draft")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /Review/ }));
  expect(screen.getByText("Bring the draft")).toBeDefined();
});

test("a calendar can be switched off, and stays off", async () => {
  fake(ok, ok);
  const first = render(<Meetings day="2027-01-04" />);
  fireEvent.click(await screen.findByRole("button", { name: "Calendars" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Home" }));
  first.unmount();

  render(<Meetings day="2027-01-04" />);
  await screen.findByText("Stand-up");
  expect(screen.queryByText("Dentist")).toBeNull();
});

test("points to System Settings when access was refused", async () => {
  fake({ status: "denied" });
  render(<Meetings day="2027-01-04" />);
  fireEvent.click(
    await screen.findByRole("button", { name: "Open System Settings" }),
  );
  expect(window.nexusCalendar?.openSettings).toHaveBeenCalledOnce();
});

test("says so when the calendar cannot be read", async () => {
  fake({ status: "nonsense" });
  render(<Meetings day="2027-01-04" />);
  expect(
    await screen.findByText("Could not read Apple Calendar."),
  ).toBeDefined();
});
