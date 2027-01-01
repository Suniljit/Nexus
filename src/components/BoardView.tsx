import {
  closestCorners,
  DndContext,
  DragOverlay,
  useDroppable,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { EllipsisIcon } from "lucide-react";
import { useState } from "react";
import { AddItem } from "@/components/AddItem";
import { NameDialog } from "@/components/NameDialog";
import { Select } from "@/components/Select";
import { Button } from "@/components/ui/button";
import { formatShort } from "@/core/dates";
import type { Column, Task } from "@/core/model";
import { boardView } from "@/core/views";
import { useNexus } from "@/hooks/use-nexus";
import { useDragSensors } from "@/hooks/use-sensors";
import { dropTarget } from "@/lib/drop";
import { cn } from "@/lib/utils";

/** Finished cards pile up, so the done column only shows the latest. */
const DONE_SHOWN = 20;

function CardFace({ task }: { task: Task }) {
  const { data, today } = useNexus();
  const project = data.projects.find((p) => p.id === task.projectId);
  return (
    <span className="block rounded-lg border bg-card p-3 text-left">
      <span className="block break-words">{task.title}</span>
      <span className="mt-2 block text-xs text-muted-foreground">
        {project?.name}
      </span>
      {task.deadline && (
        <span className="block text-xs text-muted-foreground">
          Due {formatShort(task.deadline, today)}
        </span>
      )}
    </span>
  );
}

function Card({ task }: { task: Task }) {
  const { openTask } = useNexus();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });
  return (
    <li
      ref={setNodeRef}
      className={cn(isDragging && "opacity-40")}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      {/* Click or Enter opens the card; drag or Space moves it. */}
      <div
        {...attributes}
        {...listeners}
        className="cursor-grab rounded-lg"
        onClick={() => {
          openTask(task.id);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !isDragging) openTask(task.id);
          else listeners?.["onKeyDown"]?.(event);
        }}
      >
        <CardFace task={task} />
      </div>
    </li>
  );
}

function ColumnView({
  column,
  cards,
  projectId,
  onEdit,
}: {
  column: Column;
  cards: Task[];
  projectId: string | null;
  onEdit: () => void;
}) {
  const { data, dispatch } = useNexus();
  const { setNodeRef } = useDroppable({ id: column.id });
  const [chosen, setChosen] = useState(data.projects[0]?.id ?? "");
  const isDone = column.id === data.doneColumnId;
  const shown = isDone ? recent(cards) : cards;
  const target =
    projectId ??
    (data.projects.some((p) => p.id === chosen)
      ? chosen
      : data.projects[0]?.id);

  return (
    <section
      ref={setNodeRef}
      aria-label={column.name}
      className="flex min-h-96 min-w-40 flex-1 flex-col gap-2 rounded-xl bg-muted/60 p-2"
    >
      <header className="flex items-center justify-between px-1">
        <h2 className="text-sm font-semibold">
          {column.name}{" "}
          <span className="font-normal text-muted-foreground">
            {cards.length}
          </span>
        </h2>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={`Edit column ${column.name}`}
          onClick={onEdit}
        >
          <EllipsisIcon />
        </Button>
      </header>
      <SortableContext
        items={shown.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
      >
        <ul className="flex flex-col gap-2">
          {shown.map((task) => (
            <Card key={task.id} task={task} />
          ))}
        </ul>
      </SortableContext>
      {shown.length < cards.length && (
        <a className="px-1 text-xs text-muted-foreground" href="#/logbook">
          {cards.length - shown.length} older in the Logbook
        </a>
      )}
      {target && (
        <AddItem
          label="Add card"
          onAdd={(title) => {
            dispatch({
              type: "task/add",
              id: crypto.randomUUID(),
              title,
              patch: { projectId: target, columnId: column.id },
            });
          }}
        >
          {projectId === null && (
            <Select
              aria-label="Project for the new card"
              value={target}
              onChange={(event) => {
                setChosen(event.target.value);
              }}
            >
              {data.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          )}
        </AddItem>
      )}
    </section>
  );
}

/** The most recently finished cards, still in board order. */
function recent(cards: Task[]): Task[] {
  const keep = new Set(
    [...cards]
      .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""))
      .slice(0, DONE_SHOWN),
  );
  return cards.filter((task) => keep.has(task));
}

export function BoardView({ projectId }: { projectId: string | null }) {
  const { data, dispatch } = useNexus();
  const sensors = useDragSensors();
  const [dragging, setDragging] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);

  const filter = data.projects.some((p) => p.id === projectId)
    ? projectId
    : null;
  const columns = boardView(data, filter);
  const dragged = data.tasks.find((t) => t.id === dragging);
  const editIndex = data.columns.findIndex((c) => c.id === editing);
  const edited = data.columns[editIndex];

  function onDragEnd({ active, over }: DragEndEvent) {
    setDragging(null);
    if (!over) return;
    const id = String(active.id);
    const target = dropTarget(
      columns.map(({ column, cards }) => ({
        id: column.id,
        itemIds: cards.map((t) => t.id),
      })),
      id,
      String(over.id),
    );
    if (!target) return;
    dispatch({
      type: "board/move",
      id,
      columnId: target.listId,
      beforeId: target.beforeId,
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Board</h1>
          <p className="text-muted-foreground">
            A card and a to-do are the same item.
          </p>
        </div>
        <Select
          className="w-auto"
          aria-label="Show project"
          value={filter ?? ""}
          onChange={(event) => {
            window.location.hash = `#/board/${event.target.value}`;
          }}
        >
          <option value="">All projects</option>
          {data.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      </header>
      {data.projects.length === 0 && (
        <p className="text-muted-foreground">
          The board holds the to-dos that belong to a project. Add a project in
          the sidebar to start.
        </p>
      )}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={({ active }) => {
          setDragging(String(active.id));
        }}
        onDragCancel={() => {
          setDragging(null);
        }}
        onDragEnd={onDragEnd}
      >
        <div className="flex items-stretch gap-3 overflow-x-auto pb-2">
          {columns.map(({ column, cards }) => (
            <ColumnView
              key={column.id}
              column={column}
              cards={cards}
              projectId={filter}
              onEdit={() => {
                setEditing(column.id);
              }}
            />
          ))}
        </div>
        <DragOverlay>
          {dragged ? <CardFace task={dragged} /> : null}
        </DragOverlay>
      </DndContext>
      <AddItem
        label="Add column"
        onAdd={(name) => {
          dispatch({ type: "column/add", id: crypto.randomUUID(), name });
        }}
      />
      {edited && (
        <NameDialog
          key={edited.id}
          title="Edit column"
          name={edited.name}
          deleteNote={
            edited.id === data.doneColumnId
              ? "Cards moved here are ticked off, so this column stays."
              : "its cards move to the first column."
          }
          onClose={() => {
            setEditing(null);
          }}
          onRename={(name) => {
            dispatch({ type: "column/rename", id: edited.id, name });
          }}
          {...(edited.id !== data.doneColumnId && data.columns.length > 2
            ? {
                onDelete: () => {
                  dispatch({ type: "column/delete", id: edited.id });
                },
              }
            : {})}
        >
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={editIndex === 0}
              onClick={() => {
                dispatch({ type: "column/shift", id: edited.id, by: -1 });
              }}
            >
              Move left
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={editIndex === data.columns.length - 1}
              onClick={() => {
                dispatch({ type: "column/shift", id: edited.id, by: 1 });
              }}
            >
              Move right
            </Button>
          </div>
        </NameDialog>
      )}
    </div>
  );
}
