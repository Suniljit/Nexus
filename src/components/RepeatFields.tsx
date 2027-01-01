import { Select } from "@/components/Select";
import { Input } from "@/components/ui/input";
import type { RepeatDraft } from "@/lib/repeat-draft";

export function RepeatFields({
  draft,
  onChange,
}: {
  draft: RepeatDraft;
  onChange: (draft: RepeatDraft) => void;
}) {
  const many = Number(draft.every) > 1 ? "s" : "";
  return (
    <>
      <label className="flex flex-col gap-1">
        Repeat
        <Select
          value={draft.unit}
          onChange={(event) => {
            onChange({
              ...draft,
              unit: event.target.value as RepeatDraft["unit"],
            });
          }}
        >
          <option value="">Never</option>
          <option value="day">Daily</option>
          <option value="weekday">Every weekday</option>
          <option value="week">Weekly</option>
          <option value="month">Monthly</option>
          <option value="year">Yearly</option>
        </Select>
      </label>
      {draft.unit && draft.unit !== "weekday" ? (
        <label className="flex flex-col gap-1">
          Every
          <span className="flex items-center gap-2">
            <Input
              type="number"
              min={1}
              max={999}
              className="w-20"
              value={draft.every}
              onChange={(event) => {
                onChange({ ...draft, every: event.target.value });
              }}
            />
            <span className="font-normal">
              {draft.unit}
              {many}
            </span>
          </span>
        </label>
      ) : (
        <span />
      )}
      {draft.unit && (
        <label className="col-span-2 flex flex-col gap-1">
          Count from
          <Select
            value={draft.from}
            onChange={(event) => {
              onChange({
                ...draft,
                from: event.target.value as RepeatDraft["from"],
              });
            }}
          >
            <option value="schedule">The set dates</option>
            <option value="completion">The day I tick it off</option>
          </Select>
        </label>
      )}
    </>
  );
}
