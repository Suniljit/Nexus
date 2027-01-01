// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { act } from "react";
import { afterEach, beforeEach, expect, test } from "vitest";
import { App } from "@/App";
import { browserBackend } from "@/data/backend";
import { createLocalStore } from "@/data/store";

beforeEach(() => {
  window.localStorage.clear();
  window.location.hash = "";
});
afterEach(cleanup);

function addTodo(title: string) {
  fireEvent.click(screen.getByRole("button", { name: "+ New to-do" }));
  const input = screen.getByRole("textbox", { name: "New to-do" });
  fireEvent.change(input, { target: { value: title } });
  fireEvent.submit(input);
}

test("opens on Today, where to-dos can be added and ticked off", () => {
  render(<App store={createLocalStore(browserBackend(window.localStorage))} />);
  expect(screen.getByRole("heading", { name: "Today" })).toBeDefined();

  addTodo("Water plants");
  expect(screen.getByText(/1 left/)).toBeDefined();

  fireEvent.click(screen.getByRole("checkbox", { name: "Done: Water plants" }));
  expect(screen.getByText(/0 left/)).toBeDefined();
});

test("a project's to-dos show on the board", async () => {
  const store = createLocalStore(browserBackend(window.localStorage));
  store.dispatch({ type: "project/add", id: "p", name: "Garden" });
  store.dispatch({
    type: "task/add",
    id: "a",
    title: "Buy soil",
    patch: { projectId: "p" },
  });
  render(<App store={store} />);

  await act(async () => {
    window.location.hash = "#/board";
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

  const backlog = screen.getByRole("region", { name: "Backlog" });
  expect(backlog.textContent).toContain("Buy soil");
});
