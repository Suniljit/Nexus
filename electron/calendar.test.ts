import { expect, test } from "vitest";
import { helperArguments } from "./calendar.js";

test("asks for one local day", () => {
  const [start, end, ...rest] = helperArguments("2027-01-04", false);
  expect(Number(start)).toBe(new Date(2027, 0, 4).getTime() / 1000);
  expect(Number(end)).toBe(new Date(2027, 0, 5).getTime() / 1000);
  expect(rest).toEqual([]);
});

test("only asks for permission when told to", () => {
  expect(helperArguments("2027-01-04", true)).toContain("--request");
  expect(helperArguments("2027-01-04", "yes")).not.toContain("--request");
});

test("refuses anything but a day", () => {
  expect(() => helperArguments("--request", false)).toThrow();
  expect(() => helperArguments(undefined, false)).toThrow();
});
