// Every change to the data is an action: plain, serialisable, and carrying its
// own ids and time. That lets a server replay the same changes with the same
// rules when cloud sync arrives.
import { addDays, type Day } from "./dates";
import type { Activity, Data, Repeat, Task, When } from "./model";
import { nextDate, startRepeat, type RepeatRule } from "./repeat";

export type TaskPatch = Partial<
  Pick<
    Task,
    | "title"
    | "notes"
    | "projectId"
    | "areaId"
    | "columnId"
    | "when"
    | "deadline"
    | "tags"
    | "checklist"
  >
> & { repeat?: RepeatRule | null };

export type Change =
  | { type: "task/add"; id: string; title: string; patch?: TaskPatch }
  | { type: "task/update"; id: string; patch: TaskPatch }
  | { type: "task/complete"; id: string; done: boolean }
  | { type: "task/delete"; id: string }
  /** Drop a task into Today or This Evening, before `beforeId` or at the end. */
  | {
      type: "today/move";
      id: string;
      evening: boolean;
      beforeId: string | null;
    }
  /** Drop a card into a column, before `beforeId` or at the end. */
  | {
      type: "board/move";
      id: string;
      columnId: string;
      beforeId: string | null;
    }
  | { type: "project/add"; id: string; name: string }
  | { type: "project/rename"; id: string; name: string }
  | { type: "project/delete"; id: string }
  | { type: "project/file"; id: string; areaId: string | null }
  | { type: "area/add"; id: string; name: string }
  | { type: "area/rename"; id: string; name: string }
  | { type: "area/delete"; id: string }
  | { type: "column/add"; id: string; name: string }
  | { type: "column/rename"; id: string; name: string }
  | { type: "column/shift"; id: string; by: -1 | 1 }
  | { type: "column/delete"; id: string };

export type Action = Change & { at: string; today: Day };

/** Returns the next data. An action that makes no sense returns `data` as is. */
export function reduce(data: Data, action: Action): Data {
  const next = apply(data, action);
  if (next === data || !("id" in action)) return next;
  return record(data, followRepeat(data, next, action), action);
}

function apply(data: Data, action: Action): Data {
  switch (action.type) {
    case "task/add": {
      const title = action.title.trim();
      if (!title || data.tasks.some((t) => t.id === action.id)) return data;
      const order = nextOrder(data.tasks);
      const blank: Task = {
        id: action.id,
        title,
        notes: "",
        projectId: null,
        areaId: null,
        columnId: null,
        when: { kind: "inbox" },
        deadline: null,
        tags: [],
        checklist: [],
        completedAt: null,
        completedOn: null,
        createdAt: action.at,
        updatedAt: action.at,
        todayOrder: order,
        boardOrder: order,
        repeat: null,
        nextId: null,
      };
      return {
        ...data,
        tasks: [
          ...data.tasks,
          applyPatch(data, blank, action.patch ?? {}, action),
        ],
      };
    }
    case "task/update":
      return mapTask(data, action.id, (task) =>
        applyPatch(data, task, action.patch, action),
      );
    case "task/complete":
      return mapTask(data, action.id, (task) =>
        setDone(data, task, action.done, action),
      );
    case "task/delete":
      return {
        ...data,
        tasks: data.tasks.filter((t) => t.id !== action.id),
      };
    case "today/move": {
      const task = data.tasks.find((t) => t.id === action.id);
      if (!task || action.id === action.beforeId) return data;
      const when: When = {
        kind: "date",
        date: action.today,
        evening: action.evening,
      };
      // A task scheduled for an earlier day keeps that date unless it changes
      // section, so that reordering does not rewrite history.
      const keeps =
        task.when.kind === "date" &&
        task.when.date <= action.today &&
        isEvening(task, action.today) === action.evening;
      const moved = {
        ...task,
        when: keeps ? task.when : when,
        updatedAt: action.at,
      };
      return {
        ...data,
        tasks: reorder(data.tasks, moved, action.beforeId, "todayOrder"),
      };
    }
    case "board/move": {
      const task = data.tasks.find((t) => t.id === action.id);
      const column = data.columns.find((c) => c.id === action.columnId);
      if (!task?.projectId || !column || action.id === action.beforeId) {
        return data;
      }
      const moved = applyPatch(data, task, { columnId: column.id }, action);
      return {
        ...data,
        tasks: reorder(data.tasks, moved, action.beforeId, "boardOrder"),
      };
    }
    case "project/add": {
      const name = action.name.trim();
      if (!name || data.projects.some((p) => p.id === action.id)) return data;
      return {
        ...data,
        projects: [
          ...data.projects,
          { id: action.id, name, createdAt: action.at, areaId: null },
        ],
      };
    }
    case "project/rename": {
      const name = action.name.trim();
      if (!name) return data;
      return {
        ...data,
        projects: data.projects.map((p) =>
          p.id === action.id ? { ...p, name } : p,
        ),
      };
    }
    case "project/delete":
      // The tasks survive: they only stop belonging to a project.
      return {
        ...data,
        projects: data.projects.filter((p) => p.id !== action.id),
        tasks: data.tasks.map((t) =>
          t.projectId === action.id
            ? {
                ...t,
                projectId: null,
                columnId: null,
                areaId:
                  data.projects.find((p) => p.id === action.id)?.areaId ?? null,
                updatedAt: action.at,
              }
            : t,
        ),
      };
    case "project/file": {
      const known = data.areas.some((a) => a.id === action.areaId);
      if (action.areaId !== null && !known) return data;
      return {
        ...data,
        projects: data.projects.map((p) =>
          p.id === action.id ? { ...p, areaId: action.areaId } : p,
        ),
      };
    }
    case "area/add": {
      const name = action.name.trim();
      if (!name || data.areas.some((a) => a.id === action.id)) return data;
      const area = { id: action.id, name, createdAt: action.at };
      return { ...data, areas: [...data.areas, area] };
    }
    case "area/rename": {
      const name = action.name.trim();
      if (!name) return data;
      return {
        ...data,
        areas: data.areas.map((a) => (a.id === action.id ? { ...a, name } : a)),
      };
    }
    case "area/delete":
      // Projects and to-dos survive: they only stop belonging to the area.
      return {
        ...data,
        areas: data.areas.filter((a) => a.id !== action.id),
        projects: data.projects.map((p) =>
          p.areaId === action.id ? { ...p, areaId: null } : p,
        ),
        tasks: data.tasks.map((t) =>
          t.areaId === action.id
            ? { ...t, areaId: null, updatedAt: action.at }
            : t,
        ),
      };
    case "column/add": {
      const name = action.name.trim();
      if (!name || data.columns.some((c) => c.id === action.id)) return data;
      // New columns go just before the done column when it is last.
      const columns = [...data.columns];
      const last = columns.at(-1)?.id === data.doneColumnId;
      columns.splice(last ? columns.length - 1 : columns.length, 0, {
        id: action.id,
        name,
      });
      return { ...data, columns };
    }
    case "column/rename": {
      const name = action.name.trim();
      if (!name) return data;
      return {
        ...data,
        columns: data.columns.map((c) =>
          c.id === action.id ? { ...c, name } : c,
        ),
      };
    }
    case "column/shift": {
      const from = data.columns.findIndex((c) => c.id === action.id);
      const to = from + action.by;
      const column = data.columns[from];
      if (!column || to < 0 || to >= data.columns.length) return data;
      const columns = data.columns.filter((c) => c.id !== action.id);
      columns.splice(to, 0, column);
      return { ...data, columns };
    }
    case "column/delete": {
      // The done column stays, and so does at least one column for open work.
      if (action.id === data.doneColumnId || data.columns.length <= 2) {
        return data;
      }
      const columns = data.columns.filter((c) => c.id !== action.id);
      const fallback = openColumnId({ ...data, columns });
      return {
        ...data,
        columns,
        tasks: data.tasks.map((t) =>
          t.columnId === action.id
            ? { ...t, columnId: fallback, updatedAt: action.at }
            : t,
        ),
      };
    }
  }
}

/** The oldest entries are dropped beyond this, to keep the file small. */
export const ACTIVITY_KEPT = 5000;

/** Notes what an action did to its to-do, for stand-ups and reviews. */
function record(
  before: Data,
  data: Data,
  action: Action & { id: string },
): Data {
  const was = before.tasks.find((t) => t.id === action.id);
  const task = data.tasks.find((t) => t.id === action.id);
  const subject = task ?? was;
  if (!subject) return data;

  const events: [Activity["kind"], string][] = [];
  if (!was) {
    events.push(["added", ""]);
  } else if (!task) {
    events.push(["deleted", ""]);
  } else {
    const done = task.completedAt !== null;
    if (done !== (was.completedAt !== null)) {
      events.push([done ? "completed" : "reopened", ""]);
    } else if (was.columnId !== null && task.columnId !== was.columnId) {
      const column = data.columns.find((c) => c.id === task.columnId);
      if (column) events.push(["moved", column.name]);
    }
    // Only a choice counts, not the side effect of filing it in a project.
    const chosen =
      action.type === "today/move" ||
      (action.type === "task/update" && action.patch.when !== undefined);
    if (chosen && plan(task.when) !== plan(was.when)) {
      events.push(["scheduled", plan(task.when)]);
    }
    if (task.deadline !== was.deadline) {
      events.push(["deadline", task.deadline ?? ""]);
    }
  }
  if (events.length === 0) return data;

  const entries = events.map(([kind, detail]) => ({
    at: action.at,
    day: action.today,
    kind,
    taskId: subject.id,
    title: subject.title,
    projectId: subject.projectId,
    detail,
  }));
  return {
    ...data,
    activity: [...data.activity, ...entries].slice(-ACTIVITY_KEPT),
  };
}

/** The day a to-do is planned for, or the list it waits in. */
function plan(when: When): string {
  return when.kind === "date" ? when.date : when.kind;
}

/** In This Evening only on the day it was planned for. */
export function isEvening(task: Task, today: Day): boolean {
  return (
    task.when.kind === "date" && task.when.evening && task.when.date === today
  );
}

function openColumnId(data: Data): string | null {
  return data.columns.find((c) => c.id !== data.doneColumnId)?.id ?? null;
}

function nextOrder(tasks: Task[]): number {
  return tasks.reduce(
    (max, t) => Math.max(max, t.todayOrder + 1, t.boardOrder + 1),
    0,
  );
}

function mapTask(data: Data, id: string, change: (task: Task) => Task): Data {
  return {
    ...data,
    tasks: data.tasks.map((t) => (t.id === id ? change(t) : t)),
  };
}

/** Applies a patch and keeps project, column and completion consistent. */
function applyPatch(
  data: Data,
  task: Task,
  patch: TaskPatch,
  action: Action,
): Task {
  const { repeat, ...fields } = patch;
  let next: Task = { ...task, ...fields, updatedAt: action.at };
  if (patch.title !== undefined) next.title = patch.title.trim() || task.title;
  // A newly planned task joins the bottom of Today.
  if (patch.when !== undefined) next.todayOrder = nextOrder(data.tasks);
  if (repeat !== undefined) {
    next.repeat = repeat && startRepeat(repeat, next, action.today);
  }

  const project = data.projects.find((p) => p.id === next.projectId);
  if (!project) {
    const area = data.areas.find((a) => a.id === next.areaId);
    // Filing an Inbox task under an area takes it out of the Inbox.
    if (area && next.when.kind === "inbox") next.when = { kind: "anytime" };
    return {
      ...next,
      projectId: null,
      columnId: null,
      areaId: area?.id ?? null,
    };
  }
  // A to-do in a project belongs to the project's area, not to one of its own.
  next.areaId = null;

  // Filing an Inbox task under a project takes it out of the Inbox.
  if (next.when.kind === "inbox") next.when = { kind: "anytime" };
  if (!data.columns.some((c) => c.id === next.columnId)) {
    next.columnId = next.completedAt ? data.doneColumnId : openColumnId(data);
  }
  // Choosing the done column, or leaving it, ticks or unticks the task.
  if (patch.columnId !== undefined && next.columnId !== task.columnId) {
    const done = next.columnId === data.doneColumnId;
    if (done !== (next.completedAt !== null)) {
      next = {
        ...next,
        completedAt: done ? action.at : null,
        completedOn: done ? action.today : null,
      };
    }
  }
  return next;
}

function setDone(data: Data, task: Task, done: boolean, action: Action): Task {
  if (done === (task.completedAt !== null)) return task;
  let columnId = task.columnId;
  if (task.projectId !== null) {
    if (done) columnId = data.doneColumnId;
    else if (columnId === data.doneColumnId) columnId = openColumnId(data);
  }
  return {
    ...task,
    columnId,
    completedAt: done ? action.at : null,
    completedOn: done ? action.today : null,
    updatedAt: action.at,
  };
}

/**
 * Ticking off a repeating to-do, by any route, creates the next one. Unticking
 * it takes that one away again, unless it has been changed since.
 */
function followRepeat(
  before: Data,
  data: Data,
  action: Action & { id: string },
): Data {
  const was = before.tasks.find((t) => t.id === action.id);
  const task = data.tasks.find((t) => t.id === action.id);
  if (!was || !task) return data;
  const done = task.completedAt !== null;
  if (done === (was.completedAt !== null)) return data;
  const next = data.tasks.find((t) => t.id === task.nextId);

  if (done) {
    if (!task.repeat || next) return data;
    const copy = nextCopy(data, task, task.repeat, action);
    const marked = mapTask(data, task.id, (t) => ({ ...t, nextId: copy.id }));
    return { ...marked, tasks: [...marked.tasks, copy] };
  }

  const untouched =
    next?.completedAt === null && next.updatedAt === next.createdAt;
  if (!untouched) return data;
  const unmarked = mapTask(data, task.id, (t) => ({ ...t, nextId: null }));
  return { ...unmarked, tasks: unmarked.tasks.filter((t) => t !== next) };
}

function nextCopy(
  data: Data,
  task: Task,
  repeat: Repeat,
  action: Action,
): Task {
  const date = nextDate(repeat, action.today);
  const deadline =
    repeat.deadlineAfter === null ? null : addDays(date, repeat.deadlineAfter);
  // A to-do that only ever had a deadline keeps to deadlines.
  const when: When =
    task.when.kind !== "date" && deadline !== null
      ? task.when.kind === "someday"
        ? { kind: "anytime" }
        : task.when
      : {
          kind: "date",
          date,
          evening: task.when.kind === "date" && task.when.evening,
        };
  const order = nextOrder(data.tasks);
  return {
    ...task,
    // Made from the action alone, so that replaying it gives the same to-do.
    id: `${task.id.split("@")[0] ?? task.id}@${action.at}`,
    when,
    deadline,
    columnId: task.projectId === null ? null : openColumnId(data),
    checklist: task.checklist.map((item) => ({ ...item, done: false })),
    completedAt: null,
    completedOn: null,
    createdAt: action.at,
    updatedAt: action.at,
    todayOrder: order,
    boardOrder: order,
    repeat: {
      ...repeat,
      on: date,
      start: repeat.from === "completion" ? date : repeat.start,
    },
    nextId: null,
  };
}

/**
 * Put `moved` just before `beforeId` (or last) in one of the two orderings.
 * Only the moved task changes, by taking a number between its new neighbours,
 * so that syncing a drag later means sending one record.
 */
function reorder(
  tasks: Task[],
  moved: Task,
  beforeId: string | null,
  key: "todayOrder" | "boardOrder",
): Task[] {
  const order = tasks
    .filter((t) => t.id !== moved.id)
    .sort((a, b) => a[key] - b[key]);
  const found = order.findIndex((t) => t.id === beforeId);
  const at = found === -1 ? order.length : found;
  const above = order[at - 1]?.[key];
  const below = order[at]?.[key];

  let position = 0;
  if (above !== undefined && below !== undefined) {
    position = (above + below) / 2;
  } else if (above !== undefined) {
    position = above + 1;
  } else if (below !== undefined) {
    position = below - 1;
  }

  const fits =
    (above === undefined || position > above) &&
    (below === undefined || position < below);
  if (fits) {
    return tasks.map((t) =>
      t.id === moved.id ? { ...moved, [key]: position } : t,
    );
  }

  // No number left between the neighbours (rare): space everything out again.
  order.splice(at, 0, moved);
  const positions = new Map(order.map((t, i) => [t.id, i]));
  return tasks.map((t) => {
    const task = t.id === moved.id ? moved : t;
    return { ...task, [key]: positions.get(task.id) ?? task[key] };
  });
}
