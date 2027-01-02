import { useState } from "react";
import { AddItem } from "@/components/AddItem";
import { NameDialog } from "@/components/NameDialog";
import { Select } from "@/components/Select";
import { TaskRow } from "@/components/TaskRow";
import { Button } from "@/components/ui/button";
import type { TaskPatch } from "@/core/actions";
import { formatShort } from "@/core/dates";
import type { Task } from "@/core/model";
import {
  anytimeView,
  inboxView,
  logbookView,
  projectView,
  somedayView,
  upcomingView,
} from "@/core/views";
import { useNexus } from "@/hooks/use-nexus";

function TaskList({ tasks, empty }: { tasks: Task[]; empty?: string }) {
  if (tasks.length === 0) {
    return empty ? <p className="text-muted-foreground">{empty}</p> : null;
  }
  return (
    <ul>
      {tasks.map((task) => (
        <li key={task.id}>
          <TaskRow task={task} />
        </li>
      ))}
    </ul>
  );
}

function Title({ text }: { text: string }) {
  return <h1 className="text-3xl font-semibold tracking-tight">{text}</h1>;
}

function useAddTask(patch: TaskPatch) {
  const { dispatch } = useNexus();
  return (title: string) => {
    dispatch({ type: "task/add", id: crypto.randomUUID(), title, patch });
  };
}

export function InboxView() {
  const { data } = useNexus();
  const add = useAddTask({});
  return (
    <div className="flex flex-col gap-4">
      <Title text="Inbox" />
      <TaskList tasks={inboxView(data)} empty="Nothing to sort." />
      <AddItem label="New to-do" onAdd={add} />
    </div>
  );
}

export function AnytimeView() {
  const { data, today } = useNexus();
  const add = useAddTask({ when: { kind: "anytime" } });
  return (
    <div className="flex flex-col gap-4">
      <Title text="Anytime" />
      <TaskList tasks={anytimeView(data, today)} empty="Nothing here." />
      <AddItem label="New to-do" onAdd={add} />
    </div>
  );
}

export function SomedayView() {
  const { data } = useNexus();
  const add = useAddTask({ when: { kind: "someday" } });
  return (
    <div className="flex flex-col gap-4">
      <Title text="Someday" />
      <TaskList tasks={somedayView(data)} empty="Nothing here." />
      <AddItem label="New to-do" onAdd={add} />
    </div>
  );
}

export function UpcomingView() {
  const { data, today } = useNexus();
  const groups = upcomingView(data, today);
  return (
    <div className="flex flex-col gap-4">
      <Title text="Upcoming" />
      {groups.length === 0 && (
        <p className="text-muted-foreground">
          Give a to-do a later date or a deadline and it shows up here.
        </p>
      )}
      {groups.map(({ day, tasks }) => (
        <section key={day}>
          <h2 className="font-semibold first-letter:uppercase">
            {formatShort(day, today)}
          </h2>
          <TaskList tasks={tasks} />
        </section>
      ))}
    </div>
  );
}

export function LogbookView() {
  const { data } = useNexus();
  return (
    <div className="flex flex-col gap-4">
      <Title text="Logbook" />
      <TaskList tasks={logbookView(data)} empty="Nothing finished yet." />
    </div>
  );
}

export function ProjectView({ id }: { id: string | null }) {
  const { data, dispatch } = useNexus();
  const [editing, setEditing] = useState(false);
  const [areaId, setAreaId] = useState("");
  const add = useAddTask({ projectId: id });
  const project = data.projects.find((p) => p.id === id);
  if (!project) {
    return <p className="text-muted-foreground">This project is gone.</p>;
  }
  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <Title text={project.name} />
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href={`#/board/${project.id}`}>Board</a>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setAreaId(project.areaId ?? "");
              setEditing(true);
            }}
          >
            Edit project
          </Button>
        </div>
      </header>
      <TaskList tasks={projectView(data, project.id)} empty="No open to-dos." />
      <AddItem label="New to-do" onAdd={add} />
      {editing && (
        <NameDialog
          title="Edit project"
          name={project.name}
          deleteNote="Its to-dos are kept, without a project."
          onClose={() => {
            setEditing(false);
          }}
          onRename={(name) => {
            dispatch({ type: "project/rename", id: project.id, name });
            if ((areaId || null) !== project.areaId) {
              dispatch({
                type: "project/file",
                id: project.id,
                areaId: areaId || null,
              });
            }
          }}
          onDelete={() => {
            dispatch({ type: "project/delete", id: project.id });
            window.location.hash = "#/today";
          }}
        >
          {data.areas.length > 0 && (
            <label className="flex flex-col gap-1 font-medium">
              Area
              <Select
                value={areaId}
                onChange={(event) => {
                  setAreaId(event.target.value);
                }}
              >
                <option value="">None</option>
                {data.areas.map((area) => (
                  <option key={area.id} value={area.id}>
                    {area.name}
                  </option>
                ))}
              </Select>
            </label>
          )}
        </NameDialog>
      )}
    </div>
  );
}
