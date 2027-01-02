import { expect, test } from "vitest";
import { reduce, type Change } from "./actions";
import { toMarkdown } from "./markdown";
import { dataSchema, emptyData, type Data } from "./model";
import { activityView, areaView } from "./views";

const today = "2027-01-02";

function run(changes: Change[], data: Data = emptyData()): Data {
  return changes.reduce(
    (d, change, i) =>
      reduce(d, { ...change, at: `2027-01-02T00:00:0${String(i)}Z`, today }),
    data,
  );
}

const setup: Change[] = [
  { type: "area/add", id: "home", name: "Home" },
  { type: "project/add", id: "p", name: "Garden" },
  { type: "project/file", id: "p", areaId: "home" },
  { type: "task/add", id: "a", title: "Fix tap", patch: { areaId: "home" } },
];

test("a to-do filed in an area leaves the Inbox", () => {
  const data = run(setup);
  expect(areaView(data, "home").map((t) => t.when.kind)).toEqual(["anytime"]);
});

test("moving into a project takes the to-do out of its own area", () => {
  const data = run([
    ...setup,
    { type: "task/update", id: "a", patch: { projectId: "p" } },
  ]);
  expect(data.tasks[0]?.areaId).toBeNull();
});

test("to-dos of a deleted project stay in its area", () => {
  const data = run([
    ...setup,
    { type: "task/update", id: "a", patch: { projectId: "p" } },
    { type: "project/delete", id: "p" },
  ]);
  expect(data.tasks[0]?.areaId).toBe("home");
});

test("deleting an area keeps its projects and to-dos", () => {
  const data = run([...setup, { type: "area/delete", id: "home" }]);
  expect(data.projects[0]?.areaId).toBeNull();
  expect(data.tasks[0]?.areaId).toBeNull();
});

test("files from before areas and activity still open", () => {
  const { areas, activity, ...old } = emptyData();
  expect(dataSchema.parse(old)).toMatchObject({ areas, activity });
});

test("keeps a history that outlives the to-do", () => {
  const data = run([
    { type: "project/add", id: "p", name: "Garden" },
    { type: "task/add", id: "a", title: "Dig", patch: { projectId: "p" } },
    { type: "board/move", id: "a", columnId: "doing", beforeId: null },
    { type: "task/update", id: "a", patch: { deadline: "2027-01-09" } },
    { type: "task/update", id: "a", patch: { notes: "Not worth noting" } },
    { type: "task/complete", id: "a", done: true },
    { type: "task/delete", id: "a" },
  ]);
  expect(data.activity.map((e) => [e.kind, e.detail, e.title])).toEqual([
    ["added", "", "Dig"],
    ["moved", "Doing", "Dig"],
    ["deadline", "2027-01-09", "Dig"],
    ["completed", "", "Dig"],
    ["deleted", "", "Dig"],
  ]);
  expect(activityView(data)[0]?.entries[0]?.kind).toBe("deleted");
});

test("reordering Today is not history", () => {
  const plan: Change = {
    type: "task/add",
    id: "a",
    title: "One",
    patch: { when: { kind: "date", date: today, evening: false } },
  };
  const data = run([
    plan,
    { ...plan, id: "b" },
    { type: "today/move", id: "b", evening: false, beforeId: "a" },
  ]);
  expect(data.activity.map((e) => e.kind)).toEqual(["added", "added"]);
});

test("writes everything out as Markdown", () => {
  const text = toMarkdown(
    run([
      ...setup,
      {
        type: "task/add",
        id: "b",
        title: "Buy soil",
        patch: { projectId: "p", deadline: "2027-01-09", tags: ["shop"] },
      },
      { type: "task/complete", id: "a", done: true },
    ]),
  );
  expect(text).toContain("## Home");
  expect(text).toContain(
    "### Garden\n\n- [ ] Buy soil (due 2027-01-09, Backlog, #shop)",
  );
  expect(text).toContain("## Logbook\n\n- [x] Fix tap (done 2027-01-02)");
});
