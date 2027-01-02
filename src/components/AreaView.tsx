import { useState } from "react";
import { AddItem } from "@/components/AddItem";
import { NameDialog } from "@/components/NameDialog";
import { TaskRow } from "@/components/TaskRow";
import { Button } from "@/components/ui/button";
import { areaView, projectView } from "@/core/views";
import { useNexus } from "@/hooks/use-nexus";

export function AreaView({ id }: { id: string | null }) {
  const { data, dispatch } = useNexus();
  const [editing, setEditing] = useState(false);
  const area = data.areas.find((a) => a.id === id);
  if (!area) {
    return <p className="text-muted-foreground">This area is gone.</p>;
  }
  const projects = data.projects.filter((p) => p.areaId === area.id);
  const tasks = areaView(data, area.id);

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">{area.name}</h1>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setEditing(true);
          }}
        >
          Edit area
        </Button>
      </header>
      {projects.length > 0 && (
        <ul aria-label="Projects in this area">
          {projects.map((project) => (
            <li key={project.id} className="border-b">
              <a
                className="flex justify-between py-3 font-medium"
                href={`#/project/${project.id}`}
              >
                {project.name}
                <span className="text-xs text-muted-foreground">
                  {projectView(data, project.id).length} open
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <ul>
        {tasks.map((task) => (
          <li key={task.id}>
            <TaskRow task={task} />
          </li>
        ))}
      </ul>
      <AddItem
        label="New to-do"
        onAdd={(title) => {
          dispatch({
            type: "task/add",
            id: crypto.randomUUID(),
            title,
            patch: { areaId: area.id, when: { kind: "anytime" } },
          });
        }}
      />
      <AddItem
        label="New project in this area"
        onAdd={(name) => {
          const projectId = crypto.randomUUID();
          dispatch({ type: "project/add", id: projectId, name });
          dispatch({ type: "project/file", id: projectId, areaId: area.id });
        }}
      />
      {editing && (
        <NameDialog
          title="Edit area"
          name={area.name}
          deleteNote="Its projects and to-dos are kept, without an area."
          onClose={() => {
            setEditing(false);
          }}
          onRename={(name) => {
            dispatch({ type: "area/rename", id: area.id, name });
          }}
          onDelete={() => {
            dispatch({ type: "area/delete", id: area.id });
            window.location.hash = "#/today";
          }}
        />
      )}
    </div>
  );
}
