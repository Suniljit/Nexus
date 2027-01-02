import {
  closestCorners,
  DndContext,
  useDroppable,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVerticalIcon } from "lucide-react";
import type { DOMAttributes } from "react";
import { AddItem } from "@/components/AddItem";
import { Meetings } from "@/components/Meetings";
import { TaskRow } from "@/components/TaskRow";
import { formatLong } from "@/core/dates";
import type { Task } from "@/core/model";
import { todayView } from "@/core/views";
import { useNexus } from "@/hooks/use-nexus";
import { useDragSensors } from "@/hooks/use-sensors";
import { dropTarget } from "@/lib/drop";
import { cn } from "@/lib/utils";

function SortableRow({ task }: { task: Task }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });
  // The library types its handlers loosely.
  const drag = listeners as DOMAttributes<HTMLElement> | undefined;

  return (
    <li
      ref={setNodeRef}
      className={cn("cursor-grab", isDragging && "relative z-10 shadow-md")}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      onMouseDown={drag?.onMouseDown}
      onTouchStart={drag?.onTouchStart}
    >
      <TaskRow
        task={task}
        handle={
          <button
            type="button"
            ref={setActivatorNodeRef}
            className="cursor-grab text-muted-foreground"
            {...attributes}
            onKeyDown={drag?.onKeyDown}
            aria-label={`Reorder: ${task.title}`}
          >
            <GripVerticalIcon className="size-4" />
          </button>
        }
      />
    </li>
  );
}

function Section({ id, tasks }: { id: string; tasks: Task[] }) {
  const { setNodeRef } = useDroppable({ id });
  return (
    <SortableContext
      items={tasks.map((t) => t.id)}
      strategy={verticalListSortingStrategy}
    >
      <ul ref={setNodeRef} className="min-h-6">
        {tasks.map((task) => (
          <SortableRow key={task.id} task={task} />
        ))}
      </ul>
    </SortableContext>
  );
}

export function TodayView() {
  const { data, today, dispatch } = useNexus();
  const sensors = useDragSensors();
  const { day, evening, left } = todayView(data, today);

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over) return;
    const id = String(active.id);
    const target = dropTarget(
      [
        { id: "day", itemIds: day.map((t) => t.id) },
        { id: "evening", itemIds: evening.map((t) => t.id) },
      ],
      id,
      String(over.id),
    );
    if (!target) return;
    dispatch({
      type: "today/move",
      id,
      evening: target.listId === "evening",
      beforeId: target.beforeId,
    });
  }

  const add = (title: string, inEvening: boolean) => {
    dispatch({
      type: "task/add",
      id: crypto.randomUUID(),
      title,
      patch: { when: { kind: "date", date: today, evening: inEvening } },
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Today</h1>
        <p className="text-muted-foreground">
          {formatLong(today)}, {left} left
        </p>
      </header>
      <Meetings day={today} />
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragEnd={onDragEnd}
      >
        <div className="flex flex-col gap-2">
          <Section id="day" tasks={day} />
          <AddItem
            label="New to-do"
            onAdd={(title) => {
              add(title, false);
            }}
          />
        </div>
        <section className="flex flex-col gap-2">
          <h2 className="font-semibold">This Evening</h2>
          <Section id="evening" tasks={evening} />
          <AddItem
            label="New to-do for this evening"
            onAdd={(title) => {
              add(title, true);
            }}
          />
        </section>
      </DndContext>
    </div>
  );
}
