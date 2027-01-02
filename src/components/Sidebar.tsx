import { Fragment } from "react";
import { AddItem } from "@/components/AddItem";
import { Backup } from "@/components/Backup";
import type { Project } from "@/core/model";
import { inboxView, projectTree, todayView } from "@/core/views";
import type { Store } from "@/data/store";
import { useNexus } from "@/hooks/use-nexus";
import { VIEW_NAMES, type View } from "@/hooks/use-route";
import { cn } from "@/lib/utils";

function Item({
  href,
  label,
  count,
  current,
  className,
}: {
  className?: string;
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
        className,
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
  onSearch,
}: {
  onSearch: () => void;
  store: Store;
  view: View;
  id: string | null;
}) {
  const { data, today, dispatch } = useNexus();
  const counts: Partial<Record<View, number>> = {
    inbox: inboxView(data).length,
    today: todayView(data, today).left,
  };
  const tree = projectTree(data);
  const projectItem = (project: Project, indent: boolean) => (
    <Item
      key={project.id}
      href={`#/project/${project.id}`}
      label={project.name}
      current={view === "project" && id === project.id}
      {...(indent ? { className: "md:pl-6" } : {})}
    />
  );

  return (
    <nav className="flex shrink-0 flex-row flex-wrap gap-0.5 border-b bg-muted p-3 md:w-60 md:flex-col md:flex-nowrap md:overflow-y-auto md:border-r md:border-b-0">
      <button
        type="button"
        className="flex min-h-9 items-center justify-between gap-2 rounded-lg px-3 text-muted-foreground hover:bg-foreground/5"
        onClick={onSearch}
      >
        Search
        <kbd className="text-xs">⌘K</kbd>
      </button>
      {VIEW_NAMES.map(([name, label]) => {
        const count = counts[name];
        return (
          <Item
            key={name}
            href={`#/${name}`}
            label={label}
            current={view === name}
            {...(count === undefined ? {} : { count })}
          />
        );
      })}
      <h2 className="mt-4 px-3 text-xs font-semibold text-muted-foreground">
        Projects
      </h2>
      {tree.loose.map((project) => projectItem(project, false))}
      {tree.areas.map(({ area, projects }) => (
        <Fragment key={area.id}>
          <Item
            href={`#/area/${area.id}`}
            label={area.name}
            current={view === "area" && id === area.id}
            className="font-semibold md:mt-2"
          />
          {projects.map((project) => projectItem(project, true))}
        </Fragment>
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
        <AddItem
          label="New area"
          onAdd={(name) => {
            const areaId = crypto.randomUUID();
            dispatch({ type: "area/add", id: areaId, name });
            window.location.hash = `#/area/${areaId}`;
          }}
        />
      </div>
      <div className="mt-auto px-3 pt-4">
        <Backup store={store} />
      </div>
    </nav>
  );
}
