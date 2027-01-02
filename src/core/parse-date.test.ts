import { expect, test } from "vitest";
import { parseDate, parseWhen } from "./parse-date";

// A Saturday.
const today = "2027-01-02";

test.each([
  ["today", "2027-01-02"],
  ["Tomorrow", "2027-01-03"],
  ["fri", "2027-01-08"],
  ["next friday", "2027-01-08"],
  ["sat", "2027-01-09"],
  ["next week", "2027-01-04"],
  ["next month", "2027-02-01"],
  ["weekend", "2027-01-09"],
  ["in 3 days", "2027-01-05"],
  ["+2w", "2027-01-16"],
  ["1 month", "2027-02-02"],
  ["12 jan", "2027-01-12"],
  ["January 12th", "2027-01-12"],
  ["1 jan", "2028-01-01"],
  ["12/3", "2027-03-12"],
  ["29 feb", "2028-02-29"],
  ["5 may 2029", "2029-05-05"],
  ["2027-07-04", "2027-07-04"],
])("reads %s", (text, date) => {
  expect(parseDate(text, today)).toBe(date);
});

test.each(["", "fr", "soon", "31 feb", "13/13", "jan"])(
  "does not guess at %j",
  (text) => {
    expect(parseDate(text, today)).toBeNull();
  },
);

test("reads the lists and the evening as a plan", () => {
  expect(parseWhen("someday", today)).toEqual({ kind: "someday" });
  expect(parseWhen("tonight", today)).toEqual({
    kind: "date",
    date: today,
    evening: true,
  });
});

test("does not plan a to-do in the past", () => {
  expect(parseWhen("2026-12-01", today)).toBeNull();
});
