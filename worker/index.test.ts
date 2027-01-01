import { expect, test } from "vitest";
import { handleRequest } from "./index";

test("health check responds ok", async () => {
  const response = handleRequest(new Request("https://nexus.test/api/health"));

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ ok: true });
});

test("unknown API routes are 404", () => {
  const response = handleRequest(new Request("https://nexus.test/api/nope"));

  expect(response.status).toBe(404);
});
