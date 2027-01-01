// @vitest-environment jsdom
import { beforeEach, expect, test } from "vitest";
import { createLocalStore, STORAGE_KEY } from "./store";

beforeEach(() => {
  window.localStorage.clear();
});

const add = { type: "task/add", id: "a", title: "Water plants" } as const;

test("keeps changes across restarts", () => {
  createLocalStore(window.localStorage).dispatch(add);

  const { data } = createLocalStore(window.localStorage).getSnapshot();
  expect(data.tasks.map((t) => t.title)).toEqual(["Water plants"]);
});

test("sets unreadable data aside instead of overwriting it", () => {
  window.localStorage.setItem(STORAGE_KEY, "{not json");

  const store = createLocalStore(window.localStorage);
  expect(store.getSnapshot().problem).toMatch(/could not be read/);
  store.dispatch(add);

  const kept = Object.keys(window.localStorage).find((key) =>
    key.startsWith(`${STORAGE_KEY}.unreadable.`),
  );
  expect(window.localStorage.getItem(kept ?? "")).toBe("{not json");
});

test("a backup can be restored, and other files are refused", () => {
  const store = createLocalStore(window.localStorage);
  store.dispatch(add);
  const backup = store.exportJson();
  store.dispatch({ type: "task/delete", id: "a" });

  expect(store.importJson('{"hello": 1}')).toBe(false);
  expect(store.getSnapshot().data.tasks).toHaveLength(0);
  expect(store.importJson(backup)).toBe(true);
  expect(store.getSnapshot().data.tasks).toHaveLength(1);
});
