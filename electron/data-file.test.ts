import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { createDataFile, DAILY_BACKUPS_KEPT } from "./data-file.js";

let folder: string;
let today: Date;
const open = () => createDataFile(folder, () => today);
const backups = () => fs.readdirSync(path.join(folder, "backups")).sort();
const backup = (name: string) =>
  fs.readFileSync(path.join(folder, "backups", name), "utf8");

beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), "nexus-"));
  today = new Date(2027, 0, 1, 9);
});
afterEach(() => {
  fs.rmSync(folder, { recursive: true, force: true });
});

test("there is nothing to read before the first save", () => {
  expect(open().read()).toBeNull();
});

test("saves, and reads back after a restart", () => {
  open().write("one");
  expect(open().read()).toBe("one");
});

test("a read that fails is not mistaken for no data", () => {
  fs.mkdirSync(path.join(folder, "nexus-data.json"));
  expect(() => open().read()).toThrow();
});

test("keeps the data as it was before each day's first change", () => {
  const data = open();
  data.write("one");
  data.write("two");
  today = new Date(2027, 0, 2, 9);
  data.write("three");
  data.write("four");

  expect(backups()).toEqual(["nexus-2027-01-01.json", "nexus-2027-01-02.json"]);
  expect(backup("nexus-2027-01-01.json")).toBe("one");
  expect(backup("nexus-2027-01-02.json")).toBe("two");
});

test("drops the oldest daily copies but keeps the others", () => {
  const data = open();
  data.write("start");
  data.keep("before-import");
  for (let day = 2; day < DAILY_BACKUPS_KEPT + 5; day++) {
    today = new Date(2027, 0, day, 9);
    data.write(String(day));
  }

  const daily = backups().filter((name) => name.startsWith("nexus-"));
  expect(daily).toHaveLength(DAILY_BACKUPS_KEPT);
  expect(daily[0]).toBe("nexus-2027-01-05.json");
  expect(backups().some((name) => name.startsWith("before-import"))).toBe(true);
});
