import { expect, test } from "vitest";
import { dropTarget } from "./drop";

const lists = [
  { id: "one", itemIds: ["a", "b", "c"] },
  { id: "two", itemIds: ["d"] },
  { id: "empty", itemIds: [] },
];

test.each([
  ["dragging down goes after", "a", "b", { listId: "one", beforeId: "c" }],
  ["dragging to the bottom", "a", "c", { listId: "one", beforeId: null }],
  ["dragging up goes before", "c", "a", { listId: "one", beforeId: "a" }],
  ["into another list", "a", "d", { listId: "two", beforeId: "d" }],
  ["into an empty list", "a", "empty", { listId: "empty", beforeId: null }],
  ["onto itself", "a", "a", null],
])("%s", (_name, active, over, expected) => {
  expect(dropTarget(lists, active, over)).toEqual(expected);
});
