import path from "node:path";
import { expect, test } from "vitest";
import { resolveAppPath } from "./app-path.js";

const root = path.resolve("/app/dist");

test("serves index.html for the root", () => {
  expect(resolveAppPath(root, "app://nexus/")).toBe(
    path.join(root, "index.html"),
  );
});

test("serves files inside the build", () => {
  expect(resolveAppPath(root, "app://nexus/assets/a.js")).toBe(
    path.join(root, "assets", "a.js"),
  );
});

test("refuses paths that escape the build", () => {
  expect(resolveAppPath(root, "app://nexus/..%2F..%2Fetc%2Fpasswd")).toBeNull();
});
