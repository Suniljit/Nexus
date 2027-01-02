// Every list in the app is a view over the same task records.
import { isEvening } from "./actions";
import type { Day } from "./dates";
import type { Activity, Data, Task } from "./model";

const isOpen = (task: Task) => task.completedAt === null;

const byToday = (a: Task, b: Task) => a.todayOrder - b.todayOrder;
const byBoard = (a: Task, b: Task) => a.boardOrder - b.boardOrder;
const byCreated = (a: Task, b: Task) => a.createdAt.localeCompare(b.createdAt);

/** Planned for today or earlier, or its deadline has arrived. */
function belongsToToday(task: Task, today: Day): boolean {
  if (task.when.kind === "date" && task.when.date <= today) return true;
  return task.deadline !== null && task.deadline <= today;
}

/** Finished tasks stay in Today, ticked, until the day ends. */
export function todayView(data: Data, today: Day) {
  const tasks = data.tasks
    .filter(
      (t) => belongsToToday(t, today) && (isOpen(t) || t.completedOn === today),
    )
    .sort(byToday);
  return {
    day: tasks.filter((t) => !isEvening(t, today)),
    evening: tasks.filter((t) => isEvening(t, today)),
    left: tasks.filter(isOpen).length,
  };
}

export function inboxView(data: Data): Task[] {
  return data.tasks
    .filter((t) => isOpen(t) && t.when.kind === "inbox")
    .sort(byCreated);
}

export function anytimeView(data: Data, today: Day): Task[] {
  return data.tasks
    .filter(
      (t) =>
        isOpen(t) &&
        (t.when.kind === "anytime" ||
          (t.when.kind === "date" && t.when.date <= today)),
    )
    .sort(byCreated);
}

export function somedayView(data: Data): Task[] {
  return data.tasks
    .filter((t) => isOpen(t) && t.when.kind === "someday")
    .sort(byCreated);
}

/** Future start dates and deadlines, grouped by the earlier of the two. */
export function upcomingView(data: Data, today: Day) {
  const groups = new Map<Day, Task[]>();
  for (const task of data.tasks) {
    if (!isOpen(task) || belongsToToday(task, today)) continue;
    const start = task.when.kind === "date" ? task.when.date : null;
    const day = [start, task.deadline]
      .filter((d): d is Day => d !== null)
      .sort()[0];
    if (day) groups.set(day, [...(groups.get(day) ?? []), task]);
  }
  return [...groups]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, tasks]) => ({ day, tasks: tasks.sort(byCreated) }));
}

export function logbookView(data: Data): Task[] {
  return data.tasks
    .filter((t) => !isOpen(t))
    .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));
}

export function projectView(data: Data, projectId: string): Task[] {
  return data.tasks
    .filter((t) => t.projectId === projectId && isOpen(t))
    .sort(byBoard);
}

/** Board columns, optionally narrowed to one project. */
export function boardView(data: Data, projectId: string | null) {
  const cards = data.tasks
    .filter(
      (t) =>
        t.projectId !== null &&
        (projectId === null || t.projectId === projectId),
    )
    .sort(byBoard);
  return data.columns.map((column) => ({
    column,
    cards: cards.filter((t) => t.columnId === column.id),
  }));
}

/** Open to-dos filed straight under an area, not under one of its projects. */
export function areaView(data: Data, areaId: string): Task[] {
  return data.tasks
    .filter((t) => t.areaId === areaId && isOpen(t))
    .sort(byCreated);
}

/** Areas with their projects, after the projects that have no area. */
export function projectTree(data: Data) {
  return {
    loose: data.projects.filter((p) => p.areaId === null),
    areas: data.areas.map((area) => ({
      area,
      projects: data.projects.filter((p) => p.areaId === area.id),
    })),
  };
}

/** History by day, newest first. */
export function activityView(data: Data) {
  const days = new Map<Day, Activity[]>();
  for (const entry of [...data.activity].reverse()) {
    days.set(entry.day, [...(days.get(entry.day) ?? []), entry]);
  }
  return [...days]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([day, entries]) => ({ day, entries }));
}
