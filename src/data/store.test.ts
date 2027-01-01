// @vitest-environment jsdom
import { beforeEach, expect, test } from "vitest";
import {
  browserBackend,
  fileBackend,
  STORAGE_KEY,
  type NexusFile,
} from "./backend";
import { createLocalStore } from "./store";

beforeEach(() => {
  window.localStorage.clear();
});

const open = () => createLocalStore(browserBackend(window.localStorage));

function fakeFile(contents: string | null = null) {
  const file = {
    contents,
    kept: [] as string[],
    read: () => file.contents,
    write(json: string) {
      file.contents = json;
    },
    keep(reason: string) {
      file.kept.push(file.contents ?? "");
      return reason;
    },
    reveal: () => undefined,
    onChange: () => () => undefined,
  };
  return file;
}
const openFile = (file: NexusFile) =>
  createLocalStore(fileBackend(file, window.localStorage));

const add = { type: "task/add", id: "a", title: "Water plants" } as const;

test("keeps changes across restarts", () => {
  open().dispatch(add);

  const { data } = open().getSnapshot();
  expect(data.tasks.map((t) => t.title)).toEqual(["Water plants"]);
});

test("sets unreadable data aside instead of overwriting it", () => {
  window.localStorage.setItem(STORAGE_KEY, "{not json");

  const store = open();
  expect(store.getSnapshot().problem).toMatch(/could not be read/);
  store.dispatch(add);

  const kept = Object.keys(window.localStorage).find((key) =>
    key.startsWith(`${STORAGE_KEY}.unreadable.`),
  );
  expect(window.localStorage.getItem(kept ?? "")).toBe("{not json");
});

test("a backup can be restored, and other files are refused", () => {
  const store = open();
  store.dispatch(add);
  const backup = store.exportJson();
  store.dispatch({ type: "task/delete", id: "a" });

  expect(store.importJson('{"hello": 1}')).toBe(false);
  expect(store.getSnapshot().data.tasks).toHaveLength(0);
  expect(store.importJson(backup)).toBe(true);
  expect(store.getSnapshot().data.tasks).toHaveLength(1);
});

test("data from before the file existed is moved into it, once", () => {
  open().dispatch(add);
  const file = fakeFile();

  expect(openFile(file).getSnapshot().data.tasks).toHaveLength(1);
  expect(file.contents).toContain("Water plants");
  expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();

  // A deleted file does not bring the old data back.
  file.contents = null;
  expect(openFile(file).getSnapshot().data.tasks).toHaveLength(0);
});

test("the file wins over old browser data", () => {
  open().dispatch(add);
  const file = fakeFile();
  openFile(file).dispatch({ type: "task/delete", id: "a" });
  open().dispatch(add);

  expect(openFile(file).getSnapshot().data.tasks).toHaveLength(0);
});

test("nothing is written over a file that cannot be opened", () => {
  const file = fakeFile("precious");
  const store = openFile({
    ...file,
    read: () => {
      throw new Error("no permission");
    },
  });

  expect(store.getSnapshot().problem).toMatch(/could not be opened/);
  store.dispatch(add);
  expect(store.importJson(open().exportJson())).toBe(false);
  expect(file.contents).toBe("precious");
});

test("importing keeps a copy of what was there", () => {
  const file = fakeFile();
  const store = openFile(file);
  store.dispatch(add);
  store.importJson(open().exportJson());

  expect(file.kept.at(-1)).toContain("Water plants");
});
