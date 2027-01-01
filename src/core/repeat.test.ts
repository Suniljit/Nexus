import { describe, expect, test } from "vitest";
import { reduce, type Change } from "./actions";
import { dataSchema, emptyData, type Data } from "./model";
import type { RepeatRule } from "./repeat";

// A Wednesday.
const TODAY = "2027-03-10";

function run(changes: Change[], data: Data = emptyData(), today = TODAY) {
  return changes.reduce(
    (d, change, i) =>
      reduce(d, { ...change, at: `${today}T09:00:0${String(i)}Z`, today }),
    data,
  );
}

const on = (date: string) => ({ kind: "date", date, evening: false }) as const;

const every = (
  unit: RepeatRule["unit"],
  count = 1,
  from: RepeatRule["from"] = "schedule",
): RepeatRule => ({ unit, every: count, from });

/** A repeating to-do "a" for `date`, then ticked off on `doneOn`. */
function next(repeat: RepeatRule, date: string, doneOn = date) {
  const data = run([
    {
      type: "task/add",
      id: "a",
      title: "a",
      patch: { when: on(date), repeat },
    },
  ]);
  const done = run(
    [{ type: "task/complete", id: "a", done: true }],
    data,
    doneOn,
  );
  const when = done.tasks[1]?.when;
  return when?.kind === "date" ? when.date : null;
}

const add: Change = {
  type: "task/add",
  id: "a",
  title: "Water plants",
  patch: { when: on(TODAY), repeat: every("week") },
};
const tick: Change = { type: "task/complete", id: "a", done: true };
const untick: Change = { type: "task/complete", id: "a", done: false };

describe("the next date", () => {
  test("follows the interval", () => {
    expect(next(every("day", 3), TODAY)).toBe("2027-03-13");
    expect(next(every("week", 2), TODAY)).toBe("2027-03-24");
    expect(next(every("year"), TODAY)).toBe("2028-03-10");
    expect(next(every("weekday"), "2027-03-12")).toBe("2027-03-15");
  });

  test("keeps to the end of the month without drifting", () => {
    expect(next(every("month"), "2027-01-31")).toBe("2027-02-28");
    const data = run(
      [
        {
          type: "task/add",
          id: "a",
          title: "a",
          patch: { when: on("2027-01-31"), repeat: every("month") },
        },
        tick,
      ],
      emptyData(),
      "2027-01-31",
    );
    const second = run(
      [{ type: "task/complete", id: data.tasks[1]?.id ?? "", done: true }],
      data,
      "2027-02-28",
    );
    expect(second.tasks[2]?.when).toEqual(on("2027-03-31"));
  });

  test("skips missed dates but keeps today's", () => {
    // Due Wednesdays, ticked off nearly three weeks late.
    expect(next(every("week"), TODAY, "2027-03-29")).toBe("2027-03-31");
    expect(next(every("day"), "2027-03-09", TODAY)).toBe(TODAY);
  });

  test("ticked early, moves on from this one", () => {
    expect(next(every("week"), "2027-03-17", TODAY)).toBe("2027-03-24");
  });

  test("can count from the day it was done", () => {
    const rule = every("week", 1, "completion");
    expect(next(rule, TODAY, "2027-03-12")).toBe("2027-03-19");
  });
});

describe("ticking off a repeating to-do", () => {
  test("creates the next one, with a fresh checklist", () => {
    const data = run([
      add,
      {
        type: "task/update",
        id: "a",
        patch: { checklist: [{ id: "c", text: "Ferns", done: true }] },
      },
      tick,
    ]);
    const [first, second] = data.tasks;
    expect(first?.completedAt).not.toBeNull();
    expect(first?.nextId).toBe(second?.id);
    expect(second).toMatchObject({
      title: "Water plants",
      completedAt: null,
      when: on("2027-03-17"),
      checklist: [{ id: "c", text: "Ferns", done: false }],
    });
  });

  test("works from the board too", () => {
    const data = run([
      { type: "project/add", id: "p", name: "Home" },
      add,
      { type: "task/update", id: "a", patch: { projectId: "p" } },
      { type: "board/move", id: "a", columnId: "done", beforeId: null },
    ]);
    expect(data.tasks).toHaveLength(2);
    expect(data.tasks[1]?.columnId).toBe("backlog");
  });

  test("unticking takes the new one away, and ticking makes one again", () => {
    const undone = run([add, tick, untick]);
    expect(undone.tasks).toHaveLength(1);
    expect(run([tick], undone).tasks).toHaveLength(2);
  });

  test("unticking keeps a new one that has been edited", () => {
    const data = run([add, tick]);
    const id = data.tasks[1]?.id ?? "";
    const edited = reduce(data, {
      type: "task/update",
      id,
      patch: { notes: "More" },
      at: "2027-03-10T10:00:00Z",
      today: TODAY,
    });
    const after = run([untick, tick], edited);
    expect(after.tasks).toHaveLength(2);
  });

  test("keeps the same gap to the deadline", () => {
    const data = run([
      {
        type: "task/add",
        id: "a",
        title: "Rent",
        patch: {
          when: on(TODAY),
          deadline: "2027-03-12",
          repeat: every("month"),
        },
      },
      // Put off by a day, this time only.
      { type: "task/update", id: "a", patch: { when: on("2027-03-11") } },
      tick,
    ]);
    expect(data.tasks[1]).toMatchObject({
      when: on("2027-04-10"),
      deadline: "2027-04-12",
    });
  });

  test("a deadline without a date stays that way", () => {
    const data = run([
      {
        type: "task/add",
        id: "a",
        title: "Tax",
        patch: {
          when: { kind: "anytime" },
          deadline: TODAY,
          repeat: every("year"),
        },
      },
      tick,
    ]);
    expect(data.tasks[1]).toMatchObject({
      when: { kind: "anytime" },
      deadline: "2028-03-10",
    });
  });

  test("stops once repeating is turned off", () => {
    const data = run([
      add,
      { type: "task/update", id: "a", patch: { repeat: null } },
      tick,
    ]);
    expect(data.tasks).toHaveLength(1);
  });
});

test("data saved before repeating existed still opens", () => {
  const old = run([{ type: "task/add", id: "a", title: "a" }]);
  const tasks = old.tasks.map((t) => {
    const copy: Record<string, unknown> = { ...t };
    delete copy["repeat"];
    delete copy["nextId"];
    return copy;
  });

  const data = dataSchema.parse(JSON.parse(JSON.stringify({ ...old, tasks })));

  expect(data).toEqual(old);
});
