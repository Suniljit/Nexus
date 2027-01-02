// Everything as readable text, for keeping outside Nexus. It cannot be
// imported again: the JSON backup is the copy that can.
import type { Data, Task } from "./model";
import { areaView, logbookView, projectTree, projectView } from "./views";

/** Keeps typed text on one line. */
const line = (text: string) => text.replace(/\s+/g, " ").trim();

function todo(task: Task, data: Data): string[] {
  const parts: string[] = [];
  if (task.when.kind === "date") parts.push(`when ${task.when.date}`);
  if (task.when.kind === "someday") parts.push("someday");
  if (task.deadline) parts.push(`due ${task.deadline}`);
  if (task.completedOn) parts.push(`done ${task.completedOn}`);
  const column = data.columns.find((c) => c.id === task.columnId);
  if (column && !task.completedAt) parts.push(column.name);
  parts.push(...task.tags.map((tag) => `#${tag}`));

  const box = task.completedAt ? "x" : " ";
  const extra = parts.length > 0 ? ` (${line(parts.join(", "))})` : "";
  return [
    `- [${box}] ${line(task.title)}${extra}`,
    ...task.notes
      .split("\n")
      .filter((note) => note.trim())
      .map((note) => `  > ${note}`),
    ...task.checklist.map(
      (item) => `  - [${item.done ? "x" : " "}] ${line(item.text)}`,
    ),
  ];
}

export function toMarkdown(data: Data): string {
  const out = ["# Nexus"];
  const section = (heading: string, tasks: Task[]) => {
    out.push("", heading, "");
    out.push(...tasks.flatMap((task) => todo(task, data)));
  };
  const projects = (list: Data["projects"], level: string) => {
    for (const project of list) {
      section(`${level} ${line(project.name)}`, projectView(data, project.id));
    }
  };

  const unfiled = data.tasks.filter(
    (t) => !t.completedAt && t.projectId === null && t.areaId === null,
  );
  if (unfiled.length > 0) section("## No project", unfiled);

  const tree = projectTree(data);
  projects(tree.loose, "##");
  for (const { area, projects: inArea } of tree.areas) {
    section(`## ${line(area.name)}`, areaView(data, area.id));
    projects(inArea, "###");
  }

  const done = logbookView(data);
  if (done.length > 0) section("## Logbook", done);
  return `${out.join("\n").replace(/\n{3,}/g, "\n\n")}\n`;
}
