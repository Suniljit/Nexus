import { AddItem } from "@/components/AddItem";
import { Backup } from "@/components/Backup";
import { inboxView, todayView } from "@/core/views";
import type { Store } from "@/data/store";
import { useNexus } from "@/hooks/use-nexus";
import type { View } from "@/hooks/use-route";
import { cn } from "@/lib/utils";

function Item({
  href,
  label,
  count,
  current,
}: {
  href: string;
  label: string;
  count?: number;
  current: boolean;
}) {
  return (
    <a
      href={href}
      aria-current={current ? "page" : undefined}
      className={cn(
        "flex min-h-9 items-center justify-between gap-2 rounded-lg px-3 hover:bg-foreground/5",
        current && "bg-foreground/10 font-semibold",
      )}
    >
      <span className="break-words">{label}</span>
      {count ? (
        <span className="text-xs text-muted-foreground">{count}</span>
      ) : null}
    </a>
  );
}

export function Sidebar({
  store,
  view,
  id,
}: {
  store: Store;
  view: View;
  id: string | null;
}) {
  const { data, today, dispatch } = useNexus();
  const items: [View, string, number?][] = [
    ["inbox", "Inbox", inboxView(data).length],
    ["today", "Today", todayView(data, today).left],
    ["upcoming", "Upcoming"],
    ["anytime", "Anytime"],
    ["someday", "Someday"],
    ["board", "Board"],
    ["logbook", "Logbook"],
  ];

  return (
    <nav className="flex shrink-0 flex-row flex-wrap gap-0.5 border-b bg-muted p-3 md:w-60 md:flex-col md:flex-nowrap md:overflow-y-auto md:border-r md:border-b-0">
      {items.map(([name, label, count]) => (
        <Item
          key={name}
          href={`#/${name}`}
          label={label}
          current={view === name}
          {...(count === undefined ? {} : { count })}
        />
      ))}
      <h2 className="mt-4 px-3 text-xs font-semibold text-muted-foreground">
        Projects
      </h2>
      {data.projects.map((project) => (
        <Item
          key={project.id}
          href={`#/project/${project.id}`}
          label={project.name}
          current={view === "project" && id === project.id}
        />
      ))}
      <div className="flex flex-col px-3 text-sm">
        <AddItem
          label="New project"
          onAdd={(name) => {
            const projectId = crypto.randomUUID();
            dispatch({ type: "project/add", id: projectId, name });
            window.location.hash = `#/project/${projectId}`;
          }}
        />
      </div>
      <div className="mt-auto px-3 pt-4">
        <Backup store={store} />
      </div>
    </nav>
  );
}
