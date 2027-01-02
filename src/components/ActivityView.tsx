import { formatShort, type Day } from "@/core/dates";
import type { Activity, Data } from "@/core/model";
import { activityView } from "@/core/views";
import { useNexus } from "@/hooks/use-nexus";

function describe(entry: Activity, today: Day): string {
  const date = /^\d{4}-/.test(entry.detail)
    ? formatShort(entry.detail, today)
    : null;
  switch (entry.kind) {
    case "added":
      return "Added";
    case "completed":
      return "Completed";
    case "reopened":
      return "Reopened";
    case "deleted":
      return "Deleted";
    case "moved":
      return `Moved to ${entry.detail}`;
    case "scheduled":
      if (date) return `Planned for ${date}`;
      return entry.detail === "inbox"
        ? "Moved to Inbox"
        : `Moved to ${entry.detail === "someday" ? "Someday" : "Anytime"}`;
    case "deadline":
      return date ? `Deadline set to ${date}` : "Deadline removed";
  }
}

function projectName(data: Data, id: string | null): string | undefined {
  return data.projects.find((p) => p.id === id)?.name;
}

export function ActivityView() {
  const { data, today, openTask } = useNexus();
  const days = activityView(data);
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-semibold tracking-tight">Activity</h1>
      {days.length === 0 && (
        <p className="text-muted-foreground">
          What you add, move and finish shows up here.
        </p>
      )}
      {days.map(({ day, entries }) => (
        <section key={day}>
          <h2 className="font-semibold first-letter:uppercase">
            {formatShort(day, today)}
          </h2>
          <ul>
            {entries.map((entry, index) => {
              const task = data.tasks.find((t) => t.id === entry.taskId);
              const project = projectName(data, entry.projectId);
              return (
                <li
                  key={`${entry.at}-${entry.taskId}-${entry.kind}-${String(index)}`}
                  className="flex gap-3 border-b py-2"
                >
                  <span className="w-44 shrink-0 text-muted-foreground">
                    {describe(entry, today)}
                  </span>
                  <span className="min-w-0 flex-1 break-words">
                    {task ? (
                      <button
                        type="button"
                        className="text-left"
                        onClick={() => {
                          openTask(task.id);
                        }}
                      >
                        {task.title}
                      </button>
                    ) : (
                      entry.title
                    )}
                    {project && (
                      <span className="block text-xs text-muted-foreground">
                        {project}
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
