// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { QuickCapture } from "@/components/QuickCapture";
import { browserBackend } from "@/data/backend";
import { createLocalStore } from "@/data/store";

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(cleanup);

function open() {
  const store = createLocalStore(browserBackend(window.localStorage));
  const capture = { shortcut: () => null, hide: vi.fn() };
  render(<QuickCapture store={store} capture={capture} />);
  const input = screen.getByRole("textbox", { name: "New to-do" });
  const type = (value: string) => {
    fireEvent.change(input, { target: { value } });
  };
  return { store, capture, input, type };
}

test("Return files a to-do in the Inbox and closes", () => {
  const { store, capture, input, type } = open();
  type("Call the bank");
  fireEvent.keyDown(input, { key: "Enter" });

  const [task] = store.getSnapshot().data.tasks;
  expect(task).toMatchObject({
    title: "Call the bank",
    when: { kind: "inbox" },
  });
  expect(capture.hide).toHaveBeenCalledOnce();
});

test("Command Return puts it in Today", () => {
  const { store, input, type } = open();
  type("Call the bank");
  fireEvent.keyDown(input, { key: "Enter", metaKey: true });

  expect(store.getSnapshot().data.tasks[0]?.when.kind).toBe("date");
});

test("Escape closes without adding", () => {
  const { store, capture, input, type } = open();
  type("Never mind");
  fireEvent.keyDown(input, { key: "Escape" });

  expect(store.getSnapshot().data.tasks).toEqual([]);
  expect(capture.hide).toHaveBeenCalledOnce();
});
