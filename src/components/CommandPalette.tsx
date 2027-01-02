import { useEffect, useState } from "react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { TaskPatch } from "@/core/actions";
import type { Store } from "@/data/store";
import { useNexus } from "@/hooks/use-nexus";
import { VIEW_NAMES } from "@/hooks/use-route";
import { exportBackup, exportMarkdown } from "@/lib/export";

/** Every word typed has to appear in the label, in any order. */
function matches(value: string, search: string, keywords?: string[]) {
  // The "new to-do" rows carry the typed text, and come after real matches.
  if (value.startsWith("new:")) return 0.1;
  const label = (keywords?.[0] ?? value).toLowerCase();
  const words = search.toLowerCase().split(/\s+/);
  return words.every((word) => label.includes(word)) ? 1 : 0;
}

/** The list itself. It mounts with the dialog, so it opens empty each time. */
function Palette({ store, close }: { store: Store; close: () => void }) {
  const { data, today, dispatch, openTask } = useNexus();
  const [search, setSearch] = useState("");
  const title = search.trim();

  function row(value: string, label: string, run: () => void, note?: string) {
    return (
      <CommandItem
        key={value}
        value={value}
        keywords={[label]}
        onSelect={() => {
          close();
          run();
        }}
      >
        <span className="min-w-0 flex-1 break-words">{label}</span>
        {note && <span className="text-xs text-muted-foreground">{note}</span>}
      </CommandItem>
    );
  }

  const go = (hash: string) => () => {
    window.location.hash = hash;
  };
  const add = (patch: TaskPatch) => () => {
    dispatch({ type: "task/add", id: crypto.randomUUID(), title, patch });
  };

  return (
    <Command filter={matches}>
      <CommandInput
        placeholder="Search, or type a new to-do"
        value={search}
        onValueChange={setSearch}
      />
      <CommandList>
        <CommandEmpty>Nothing matches.</CommandEmpty>
        <CommandGroup heading="Go to">
          {VIEW_NAMES.map(([view, label]) =>
            row(`view:${view}`, label, go(`#/${view}`)),
          )}
          {data.areas.map((area) =>
            row(`area:${area.id}`, area.name, go(`#/area/${area.id}`), "Area"),
          )}
          {data.projects.map((project) =>
            row(
              `project:${project.id}`,
              project.name,
              go(`#/project/${project.id}`),
              "Project",
            ),
          )}
        </CommandGroup>
        {title && (
          <CommandGroup heading="To-dos">
            {data.tasks.map((task) =>
              row(
                `task:${task.id}`,
                task.title,
                () => {
                  openTask(task.id);
                },
                task.completedAt ? "Done" : undefined,
              ),
            )}
          </CommandGroup>
        )}
        <CommandGroup heading="Actions">
          {row("export:json", "Export backup (JSON)", () => {
            exportBackup(store.exportJson());
          })}
          {row("export:md", "Export as Markdown", () => {
            exportMarkdown(data);
          })}
          {title && row("new:inbox", `New to-do in Inbox: ${title}`, add({}))}
          {title &&
            row(
              "new:today",
              `New to-do for today: ${title}`,
              add({ when: { kind: "date", date: today, evening: false } }),
            )}
        </CommandGroup>
      </CommandList>
    </Command>
  );
}

/** Command K: jump anywhere, find a to-do or add one. */
export function CommandPalette({
  store,
  open,
  onOpenChange,
}: {
  store: Store;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k") return;
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
      // Not on top of another dialog, which may hold unsaved changes.
      if (!open && document.querySelector('[role="dialog"][data-state="open"]'))
        return;
      event.preventDefault();
      onOpenChange(!open);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden p-0" showCloseButton={false}>
        <DialogTitle className="sr-only">Search and commands</DialogTitle>
        <DialogDescription className="sr-only">
          Type to find a list, project or to-do, or to add a to-do.
        </DialogDescription>
        <Palette
          store={store}
          close={() => {
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
