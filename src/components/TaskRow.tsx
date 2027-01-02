import { RepeatIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { formatShort, type Day } from "@/core/dates";
import type { Task } from "@/core/model";
import { useNexus } from "@/hooks/use-nexus";
import { cn } from "@/lib/utils";

function details(task: Task, today: Day): ReactNode[] {
  const parts: ReactNode[] = task.tags.map((tag) => (
    <span key={`tag-${tag}`} className="rounded-full bg-muted px-2">
      {tag}
    </span>
  ));
  if (task.repeat) {
    parts.push(
      <RepeatIcon
        key="repeat"
        role="img"
        aria-label="Repeats"
        aria-hidden={false}
        className="size-3.5"
      />,
    );
  }
  if (task.checklist.length > 0) {
    const done = task.checklist.filter((item) => item.done).length;
    parts.push(
      <span key="checklist">
        {done}/{task.checklist.length}
      </span>,
    );
  }
  if (task.deadline) {
    const overdue = task.deadline < today && !task.completedAt;
    parts.push(
      <span key="deadline" className={cn(overdue && "text-destructive")}>
        {overdue ? "Overdue, " : "Due "}
        {formatShort(task.deadline, today)}
      </span>,
    );
  }
  return parts;
}

export function TaskRow({ task, handle }: { task: Task; handle?: ReactNode }) {
  const { data, today, dispatch, openTask } = useNexus();
  const project = data.projects.find((p) => p.id === task.projectId);
  const area = data.areas.find((a) => a.id === task.areaId);
  const done = task.completedAt !== null;
  const home = project?.name ?? area?.name;

  return (
    <div
      className={cn(
        "flex min-h-12 items-center gap-3 border-b bg-background py-1",
        done && "opacity-50",
      )}
    >
      <Checkbox
        className="size-5"
        checked={done}
        aria-label={`Done: ${task.title}`}
        onCheckedChange={(checked) => {
          dispatch({
            type: "task/complete",
            id: task.id,
            done: checked === true,
          });
        }}
      />
      <button
        type="button"
        className="min-w-0 flex-1 text-left"
        onClick={() => {
          openTask(task.id);
        }}
      >
        <span className={cn("block break-words", done && "line-through")}>
          {task.title}
        </span>
        {home && (
          <span className="block text-xs text-muted-foreground">{home}</span>
        )}
      </button>
      <span className="flex shrink-0 flex-wrap items-center justify-end gap-2 text-xs text-muted-foreground">
        {details(task, today)}
      </span>
      {handle}
    </div>
  );
}
