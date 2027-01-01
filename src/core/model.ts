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
});

const projectSchema = z.object({
  id: z.string(),
  name: z.string(),
  createdAt: z.string(),
});

const columnSchema = z.object({ id: z.string(), name: z.string() });

export const dataSchema = z.object({
  version: z.literal(1),
  projects: z.array(projectSchema),
  columns: z.array(columnSchema).min(2),
  /** The column that means "finished": moving a card there ticks it off. */
  doneColumnId: z.string(),
  tasks: z.array(taskSchema),
});

export type When = z.infer<typeof whenSchema>;
export type ChecklistItem = z.infer<typeof checklistItemSchema>;
export type Task = z.infer<typeof taskSchema>;
export type Project = z.infer<typeof projectSchema>;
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
  };
}
