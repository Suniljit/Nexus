import { describe, expect, test } from "vitest";
import { reduce, type Change } from "./actions";
import { emptyData, type Data } from "./model";
import {
  boardView,
  inboxView,
  logbookView,
  todayView,
  upcomingView,
} from "./views";

const TODAY = "2027-03-10";

function run(changes: Change[], data: Data = emptyData(), today = TODAY) {
  return changes.reduce(
    (d, change) => reduce(d, { ...change, at: `${today}T09:00:00Z`, today }),
    data,
  );
}

const forToday = (id: string): Change => ({
  type: "task/add",
  id,
  title: id,
  patch: { when: { kind: "date", date: TODAY, evening: false } },
});

const project: Change = { type: "project/add", id: "p", name: "Project" };
const card = (id: string): Change => ({
  type: "task/add",
  id,
  title: id,
  patch: { projectId: "p" },
});

const ids = (tasks: { id: string }[]) => tasks.map((t) => t.id);
const task = (data: Data, id: string) => data.tasks.find((t) => t.id === id);
const cards = (data: Data, columnId: string) =>
  ids(boardView(data, null).find((c) => c.column.id === columnId)?.cards ?? []);

describe("Today", () => {
  const three = run([forToday("a"), forToday("b"), forToday("c")]);

  test("dragging reorders it", () => {
    const data = run(
      [{ type: "today/move", id: "c", evening: false, beforeId: "a" }],
      three,
    );
    expect(ids(todayView(data, TODAY).day)).toEqual(["c", "a", "b"]);
  });

  test("a drag changes only the task that moved", () => {
    const data = run(
      [{ type: "today/move", id: "c", evening: false, beforeId: "b" }],
      three,
    );
    expect(task(data, "a")).toEqual(task(three, "a"));
    expect(task(data, "b")).toEqual(task(three, "b"));
  });

  test("the order survives many drags into the same gap", () => {
    let data = three;
    for (let i = 0; i < 200; i++) {
      const [, second, third] = ids(todayView(data, TODAY).day);
      data = run(
        [
          {
            type: "today/move",
            id: third ?? "",
            evening: false,
            beforeId: second ?? "",
          },
        ],
        data,
      );
    }
    // An even number of swaps puts the last two back.
    expect(ids(todayView(data, TODAY).day)).toEqual(["a", "b", "c"]);
  });

  test("dragging to This Evening lasts until the next day", () => {
    const data = run(
      [{ type: "today/move", id: "a", evening: true, beforeId: null }],
      three,
    );
    expect(ids(todayView(data, TODAY).evening)).toEqual(["a"]);

    const tomorrow = todayView(data, "2027-03-11");
    expect(ids(tomorrow.day)).toEqual(["b", "c", "a"]);
    expect(tomorrow.evening).toEqual([]);
  });

  test("a due deadline brings a task in", () => {
    const data = run([
      {
        type: "task/add",
        id: "due",
        title: "due",
        patch: { deadline: TODAY },
      },
    ]);
    expect(ids(todayView(data, TODAY).day)).toEqual(["due"]);
  });

  test("finished tasks stay until the day ends, then go to the Logbook", () => {
    const data = run([{ type: "task/complete", id: "a", done: true }], three);
    expect(todayView(data, TODAY).day).toHaveLength(3);
    expect(todayView(data, TODAY).left).toBe(2);
    expect(ids(todayView(data, "2027-03-11").day)).toEqual(["b", "c"]);
    expect(ids(logbookView(data))).toEqual(["a"]);
  });

  test("later dates and deadlines are in Upcoming", () => {
    const data = run([
      {
        type: "task/add",
        id: "later",
        title: "later",
        patch: { when: { kind: "date", date: "2027-03-20", evening: false } },
      },
    ]);
    expect(todayView(data, TODAY).day).toEqual([]);
    expect(upcomingView(data, TODAY).map((g) => g.day)).toEqual(["2027-03-20"]);
  });
});

describe("Board", () => {
  const two = run([project, card("a"), card("b")]);

  test("a to-do without a project is on no board", () => {
    const data = run([{ type: "task/add", id: "x", title: "x" }], two);
    expect(ids(inboxView(data))).toEqual(["x"]);
    expect(boardView(data, null).flatMap((c) => c.cards)).toHaveLength(2);
  });

  test("filing an Inbox task under a project makes it a card", () => {
    const data = run(
      [
        { type: "task/add", id: "x", title: "x" },
        { type: "task/update", id: "x", patch: { projectId: "p" } },
      ],
      two,
    );
    expect(inboxView(data)).toEqual([]);
    expect(cards(data, "backlog")).toEqual(["a", "b", "x"]);
  });

  test("cards move between and within columns", () => {
    const data = run(
      [
        { type: "board/move", id: "b", columnId: "backlog", beforeId: "a" },
        { type: "board/move", id: "a", columnId: "doing", beforeId: null },
      ],
      two,
    );
    expect(cards(data, "backlog")).toEqual(["b"]);
    expect(cards(data, "doing")).toEqual(["a"]);
  });

  test("the done column and the tick box are the same thing", () => {
    const moved = run(
      [{ type: "board/move", id: "a", columnId: "done", beforeId: null }],
      two,
    );
    expect(task(moved, "a")?.completedOn).toBe(TODAY);

    const unticked = run(
      [{ type: "task/complete", id: "a", done: false }],
      moved,
    );
    expect(task(unticked, "a")?.columnId).toBe("backlog");

    const ticked = run([{ type: "task/complete", id: "b", done: true }], two);
    expect(cards(ticked, "done")).toEqual(["b"]);
  });

  test("a card added to the done column is finished", () => {
    const data = run(
      [
        {
          type: "task/add",
          id: "x",
          title: "x",
          patch: { projectId: "p", columnId: "done" },
        },
      ],
      two,
    );
    expect(task(data, "x")?.completedAt).not.toBeNull();
  });

  test("columns can be added, renamed, moved and deleted", () => {
    const data = run(
      [
        { type: "column/add", id: "review", name: "Review" },
        { type: "column/rename", id: "next", name: "Up next" },
        { type: "column/shift", id: "review", by: -1 },
        { type: "board/move", id: "a", columnId: "review", beforeId: null },
        { type: "column/delete", id: "review" },
        { type: "column/delete", id: "done" },
      ],
      two,
    );
    expect(data.columns.map((c) => c.name)).toEqual([
      "Backlog",
      "Up next",
      "Doing",
      "Blocked",
      "Done",
    ]);
    expect(cards(data, "backlog")).toContain("a");
  });

  test("deleting a project keeps its to-dos", () => {
    const data = run([{ type: "project/delete", id: "p" }], two);
    expect(data.tasks).toHaveLength(2);
    expect(data.tasks.every((t) => t.projectId === null)).toBe(true);
  });
});
