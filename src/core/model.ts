// The data model. It has no browser or React dependencies, so the Worker (and
// later the MCP server) can use the same types and rules as the app.
import { z } from "zod";

const day = z.iso.date();

/** When a task is meant to be worked on (Things 3 calls this "When"). */
const whenSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("inbox") }),
  z.object({ kind: z.literal("anytime") }),
  z.object({ kind: z.literal("someday") }),
  z.object({ kind: z.literal("date"), date: day, evening: z.boolean() }),
]);

const checklistItemSchema = z.object({
  id: z.string(),
  text: z.string(),
  done: z.boolean(),
});

const repeatSchema = z.object({
  every: z.number().int().min(1).max(999),
  unit: z.enum(["day", "weekday", "week", "month", "year"]),
  /** Keep to set dates, or count again from the day it was ticked off. */
  from: z.enum(["schedule", "completion"]),
  /** The first date of the series, so that "the 31st" does not drift. */
  start: day,
  /** The series date this to-do stands for, even if it was moved since. */
  on: day,
  /** Days from that date to the deadline, or null for no deadline. */
  deadlineAfter: z.number().int().nullable(),
});

const taskSchema = z.object({
  id: z.string(),
  title: z.string(),
  notes: z.string(),
  projectId: z.string().nullable(),
  /** Board column. Only meaningful while the task belongs to a project. */
  columnId: z.string().nullable(),
  when: whenSchema,
  deadline: day.nullable(),
  tags: z.array(z.string()),
  checklist: z.array(checklistItemSchema),
  /** When it was ticked off; `completedOn` is the local day of that moment. */
  completedAt: z.string().nullable(),
  completedOn: day.nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  /** Position in Today, and in a board column. Lower comes first. */
  todayOrder: z.number(),
  boardOrder: z.number(),
  // Added after version 1 shipped: the defaults let older files still open.
  repeat: repeatSchema.nullable().default(null),
  /** The to-do that ticking this repeating one off created. */
  nextId: z.string().nullable().default(null),
  /** The area it sits in directly. Always null while it is in a project. */
  areaId: z.string().nullable().default(null),
});

const projectSchema = z.object({
  id: z.string(),
  name: z.string(),
  createdAt: z.string(),
  areaId: z.string().nullable().default(null),
});

/** A part of life or work that projects and loose to-dos belong to. */
const areaSchema = z.object({
  id: z.string(),
  name: z.string(),
  createdAt: z.string(),
});

const activitySchema = z.object({
  at: z.string(),
  /** The local day it happened on. */
  day,
  kind: z.enum([
    "added",
    "completed",
    "reopened",
    "moved",
    "scheduled",
    "deadline",
    "deleted",
  ]),
  taskId: z.string(),
  /** The title at the time, so that deleted to-dos can still be named. */
  title: z.string(),
  projectId: z.string().nullable(),
  /** The column, plan or date it changed to, in words. */
  detail: z.string(),
});

const columnSchema = z.object({ id: z.string(), name: z.string() });

export const dataSchema = z.object({
  version: z.literal(1),
  projects: z.array(projectSchema),
  columns: z.array(columnSchema).min(2),
  /** The column that means "finished": moving a card there ticks it off. */
  doneColumnId: z.string(),
  tasks: z.array(taskSchema),
  areas: z.array(areaSchema).default([]),
  /** What happened to to-dos, oldest first. */
  activity: z.array(activitySchema).default([]),
});

export type When = z.infer<typeof whenSchema>;
export type Repeat = z.infer<typeof repeatSchema>;
export type ChecklistItem = z.infer<typeof checklistItemSchema>;
export type Task = z.infer<typeof taskSchema>;
export type Project = z.infer<typeof projectSchema>;
export type Area = z.infer<typeof areaSchema>;
export type Activity = z.infer<typeof activitySchema>;
export type Column = z.infer<typeof columnSchema>;
export type Data = z.infer<typeof dataSchema>;

export function emptyData(): Data {
  return {
    version: 1,
    projects: [],
    columns: [
      { id: "backlog", name: "Backlog" },
      { id: "next", name: "Next" },
      { id: "doing", name: "Doing" },
      { id: "blocked", name: "Blocked" },
      { id: "done", name: "Done" },
    ],
    doneColumnId: "done",
    tasks: [],
    areas: [],
    activity: [],
  };
}
