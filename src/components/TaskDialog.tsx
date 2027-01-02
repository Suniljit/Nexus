import { XIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { DeleteButton } from "@/components/DeleteButton";
import { RepeatFields } from "@/components/RepeatFields";
import { Select } from "@/components/Select";
import { TypedDate } from "@/components/TypedDate";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { reduce, type TaskPatch } from "@/core/actions";
import { addDays, formatShort, type Day } from "@/core/dates";
import type { ChecklistItem, Task, When } from "@/core/model";
import { parseDate, parseWhen } from "@/core/parse-date";
import { nextDate } from "@/core/repeat";
import { useNexus } from "@/hooks/use-nexus";
import { draftOf, ruleOf } from "@/lib/repeat-draft";

type Choice = "inbox" | "today" | "evening" | "date" | "anytime" | "someday";

function choiceOf(task: Pick<Task, "when">, today: Day): Choice {
  if (task.when.kind !== "date") return task.when.kind;
  if (task.when.date > today) return "date";
  return task.when.evening && task.when.date === today ? "evening" : "today";
}

const LISTS = { inbox: "Inbox", anytime: "Anytime", someday: "Someday" };

function describeWhen(when: When, today: Day): string {
  if (when.kind !== "date") return LISTS[when.kind];
  return when.evening ? "This Evening" : formatShort(when.date, today);
}

function parseTags(text: string): string[] {
  const tags = text.split(",").map((tag) => tag.trim());
  return [...new Set(tags.filter(Boolean))];
}

function Checklist({
  items,
  onChange,
}: {
  items: ChecklistItem[];
  onChange: (items: ChecklistItem[]) => void;
}) {
  const [text, setText] = useState("");
  const set = (id: string, change: Partial<ChecklistItem>) => {
    onChange(items.map((i) => (i.id === id ? { ...i, ...change } : i)));
  };
  const add = () => {
    if (!text.trim()) return;
    onChange([
      ...items,
      { id: crypto.randomUUID(), text: text.trim(), done: false },
    ]);
    setText("");
  };
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="mb-1 text-sm font-medium">Checklist</legend>
      {items.map((item) => (
        <div key={item.id} className="flex items-center gap-2">
          <Checkbox
            checked={item.done}
            aria-label={`Done: ${item.text}`}
            onCheckedChange={(checked) => {
              set(item.id, { done: checked === true });
            }}
          />
          <Input
            aria-label="Checklist item"
            value={item.text}
            onChange={(event) => {
              set(item.id, { text: event.target.value });
            }}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Remove ${item.text}`}
            onClick={() => {
              onChange(items.filter((i) => i.id !== item.id));
            }}
          >
            <XIcon />
          </Button>
        </div>
      ))}
      <Input
        aria-label="New checklist item"
        placeholder="Add an item, then press Enter"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
        }}
        onBlur={add}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          add();
        }}
      />
    </fieldset>
  );
}

/** Edit one to-do. Closing it any way saves what changed. */
export function TaskDialog({
  task,
  onClose,
}: {
  task: Task;
  onClose: () => void;
}) {
  const { data, today, dispatch } = useNexus();
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes);
  const [picked, setChoice] = useState(() => choiceOf(task, today));
  const [pickedDate, setDate] = useState(() =>
    task.when.kind === "date" && task.when.date > today
      ? task.when.date
      : addDays(today, 1),
  );
  const [pickedDeadline, setDeadline] = useState(task.deadline ?? "");
  // Words in a typed box win over the pickers for as long as they make sense.
  const [whenText, setWhenText] = useState("");
  const [deadlineText, setDeadlineText] = useState("");
  const typedWhen = parseWhen(whenText, today);
  const typedDeadline = parseDate(deadlineText, today);
  const choice = typedWhen ? choiceOf({ when: typedWhen }, today) : picked;
  const date =
    typedWhen?.kind === "date" && typedWhen.date > today
      ? typedWhen.date
      : pickedDate;
  const deadline = typedDeadline ?? pickedDeadline;
  const [projectId, setProjectId] = useState(task.projectId ?? "");
  const [areaId, setAreaId] = useState(task.areaId ?? "");
  const [columnId, setColumnId] = useState(task.columnId);
  const [tags, setTags] = useState(task.tags.join(", "));
  const [checklist, setChecklist] = useState(task.checklist);
  const [repeat, setRepeat] = useState(() => draftOf(task.repeat));
  const [moveSeries, setMoveSeries] = useState(false);

  const rule = ruleOf(repeat);
  const ruleChanged =
    JSON.stringify(rule) !== JSON.stringify(ruleOf(draftOf(task.repeat)));

  function when(): When {
    switch (choice) {
      case "today":
        return { kind: "date", date: today, evening: false };
      case "evening":
        return { kind: "date", date: today, evening: true };
      case "date":
        return date
          ? { kind: "date", date, evening: false }
          : { kind: "anytime" };
      default:
        return { kind: choice };
    }
  }

  function datesChanged(patch: TaskPatch): boolean {
    return patch.when !== undefined || patch.deadline !== undefined;
  }

  /** The date of the copy that ticking this off today would create. */
  function upcoming(patch: TaskPatch): Day | null {
    const saved = reduce(data, {
      type: "task/update",
      id: task.id,
      patch,
      at: task.updatedAt,
      today,
    }).tasks.find((t) => t.id === task.id);
    return saved?.repeat ? nextDate(saved.repeat, today) : null;
  }

  // Only what changed, so that saving does not reorder or rewrite anything.
  function changes(): TaskPatch {
    const patch: TaskPatch = {};
    if (title !== task.title) patch.title = title;
    if (notes !== task.notes) patch.notes = notes;
    const moved =
      choice !== choiceOf(task, today) ||
      (choice === "date" &&
        task.when.kind === "date" &&
        date !== task.when.date);
    if (moved) patch.when = when();
    if ((deadline || null) !== task.deadline) {
      patch.deadline = deadline || null;
    }
    if ((projectId || null) !== task.projectId) {
      patch.projectId = projectId || null;
    }
    if ((areaId || null) !== task.areaId) patch.areaId = areaId || null;
    // Sending the rule again restarts the series at the new date.
    if (ruleChanged || (moveSeries && datesChanged(patch))) {
      patch.repeat = rule;
    }
    if (columnId !== task.columnId) patch.columnId = columnId;
    if (tags !== task.tags.join(", ")) patch.tags = parseTags(tags);
    if (checklist !== task.checklist) {
      patch.checklist = checklist.filter((item) => item.text.trim());
    }
    return patch;
  }

  function saveAndClose() {
    const patch = changes();
    if (Object.keys(patch).length > 0) {
      dispatch({ type: "task/update", id: task.id, patch });
    }
    onClose();
  }

  const pending = changes();
  const next = task.completedAt ? null : upcoming(pending);

  // Quitting with the dialog open saves too.
  useEffect(() => {
    window.addEventListener("beforeunload", saveAndClose);
    return () => {
      window.removeEventListener("beforeunload", saveAndClose);
    };
  });

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) saveAndClose();
      }}
    >
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogTitle className="sr-only">Edit to-do</DialogTitle>
        <DialogDescription className="sr-only">
          Changes are saved when you close this.
        </DialogDescription>
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            saveAndClose();
          }}
        >
          <Input
            className="mr-6 w-auto font-medium"
            aria-label="Title"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
            }}
          />
          <Textarea
            aria-label="Notes"
            placeholder="Notes"
            value={notes}
            onChange={(event) => {
              setNotes(event.target.value);
            }}
          />
          <div className="grid grid-cols-2 gap-3 text-sm font-medium">
            <label className="flex flex-col gap-1">
              When
              <Select
                value={choice}
                onChange={(event) => {
                  setWhenText("");
                  setDate(date);
                  setChoice(event.target.value as Choice);
                }}
              >
                <option
                  value="inbox"
                  disabled={projectId !== "" || areaId !== ""}
                >
                  Inbox
                </option>
                <option value="today">Today</option>
                <option value="evening">This Evening</option>
                <option value="date">On a date</option>
                <option value="anytime">Anytime</option>
                <option value="someday">Someday</option>
              </Select>
            </label>
            {choice === "date" ? (
              <label className="flex flex-col gap-1">
                Date
                <Input
                  type="date"
                  min={addDays(today, 1)}
                  value={date}
                  onChange={(event) => {
                    setWhenText("");
                    setChoice("date");
                    setDate(event.target.value);
                  }}
                />
              </label>
            ) : (
              <span />
            )}
            <TypedDate
              label="Type when"
              text={whenText}
              read={typedWhen && describeWhen(typedWhen, today)}
              onChange={setWhenText}
            />
            <span />
            <label className="flex flex-col gap-1">
              Deadline
              <Input
                type="date"
                value={deadline}
                onChange={(event) => {
                  setDeadlineText("");
                  setDeadline(event.target.value);
                }}
              />
              <TypedDate
                label="Type deadline"
                text={deadlineText}
                read={typedDeadline && formatShort(typedDeadline, today)}
                onChange={setDeadlineText}
              />
            </label>
            <label className="flex flex-col gap-1">
              Tags
              <Input
                placeholder="home, errand"
                value={tags}
                onChange={(event) => {
                  setTags(event.target.value);
                }}
              />
            </label>
            <label className="flex flex-col gap-1">
              Project or area
              <Select
                value={projectId ? `p:${projectId}` : areaId && `a:${areaId}`}
                onChange={(event) => {
                  const [kind, id = ""] = event.target.value.split(":");
                  setProjectId(kind === "p" ? id : "");
                  setAreaId(kind === "a" ? id : "");
                  if (id && choice === "inbox") {
                    setWhenText("");
                    setChoice("anytime");
                  }
                }}
              >
                <option value="">None</option>
                {data.projects.map((p) => (
                  <option key={p.id} value={`p:${p.id}`}>
                    {p.name}
                  </option>
                ))}
                {data.areas.length > 0 && (
                  <optgroup label="Areas">
                    {data.areas.map((a) => (
                      <option key={a.id} value={`a:${a.id}`}>
                        {a.name}
                      </option>
                    ))}
                  </optgroup>
                )}
              </Select>
            </label>
            {projectId && task.columnId && (
              <label className="flex flex-col gap-1">
                Board column
                <Select
                  value={columnId ?? ""}
                  onChange={(event) => {
                    setColumnId(event.target.value);
                  }}
                >
                  {data.columns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </label>
            )}
            <RepeatFields draft={repeat} onChange={setRepeat} />
          </div>
          {task.repeat && rule && !ruleChanged && datesChanged(pending) && (
            <label className="flex items-center gap-2">
              <Checkbox
                checked={moveSeries}
                onCheckedChange={(checked) => {
                  setMoveSeries(checked === true);
                }}
              />
              Move the later ones too
            </label>
          )}
          {next && (
            <p className="text-muted-foreground">
              Ticked off today, the next one is {formatShort(next, today)}.
            </p>
          )}
          <Checklist items={checklist} onChange={setChecklist} />
          <div className="flex justify-between gap-2">
            <DeleteButton
              label="Delete to-do"
              onDelete={() => {
                dispatch({ type: "task/delete", id: task.id });
                onClose();
              }}
            />
            <Button type="submit">Done</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
