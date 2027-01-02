import { useState, useSyncExternalStore } from "react";
import { ActivityView } from "@/components/ActivityView";
import { AreaView } from "@/components/AreaView";
import { BoardView } from "@/components/BoardView";
import { CommandPalette } from "@/components/CommandPalette";
import {
  AnytimeView,
  InboxView,
  LogbookView,
  ProjectView,
  SomedayView,
  UpcomingView,
} from "@/components/ListViews";
import { Sidebar } from "@/components/Sidebar";
import { TaskDialog } from "@/components/TaskDialog";
import { TodayView } from "@/components/TodayView";
import type { Store } from "@/data/store";
import { NexusContext } from "@/hooks/use-nexus";
import { useRoute, type View } from "@/hooks/use-route";
import { useToday } from "@/hooks/use-today";
import { cn } from "@/lib/utils";

function Screen({ view, id }: { view: View; id: string | null }) {
  switch (view) {
    case "today":
      return <TodayView />;
    case "inbox":
      return <InboxView />;
    case "upcoming":
      return <UpcomingView />;
    case "anytime":
      return <AnytimeView />;
    case "someday":
      return <SomedayView />;
    case "logbook":
      return <LogbookView />;
    case "board":
      return <BoardView projectId={id} />;
    case "project":
      return <ProjectView key={id} id={id} />;
    case "area":
      return <AreaView key={id} id={id} />;
    case "activity":
      return <ActivityView />;
  }
}

export function App({ store }: { store: Store }) {
  const { data, problem } = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
  );
  const today = useToday();
  const { view, id } = useRoute();
  const [openId, setOpenId] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const open = data.tasks.find((t) => t.id === openId);

  return (
    <NexusContext
      value={{ data, today, dispatch: store.dispatch, openTask: setOpenId }}
    >
      <div className="flex min-h-svh flex-col text-sm md:h-svh md:flex-row">
        <Sidebar
          store={store}
          view={view}
          id={id}
          onSearch={() => {
            setSearching(true);
          }}
        />
        <main className="min-w-0 flex-1 overflow-y-auto p-6 md:p-10">
          {problem && (
            <p role="alert" className="mb-4 text-destructive">
              {problem}
            </p>
          )}
          <div className={cn(view !== "board" && "mx-auto max-w-2xl")}>
            <Screen view={view} id={id} />
          </div>
        </main>
      </div>
      <CommandPalette
        store={store}
        open={searching}
        onOpenChange={setSearching}
      />
      {open && (
        <TaskDialog
          key={open.id}
          task={open}
          onClose={() => {
            setOpenId(null);
          }}
        />
      )}
    </NexusContext>
  );
}
