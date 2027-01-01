import type { RepeatRule } from "@/core/repeat";

/** What the boxes hold. An empty unit means it does not repeat. */
export interface RepeatDraft {
  unit: RepeatRule["unit"] | "";
  every: string;
  from: RepeatRule["from"];
}

export function draftOf(rule: RepeatRule | null): RepeatDraft {
  return rule
    ? { unit: rule.unit, every: String(rule.every), from: rule.from }
    : { unit: "", every: "1", from: "schedule" };
}

export function ruleOf({ unit, every, from }: RepeatDraft): RepeatRule | null {
  if (!unit) return null;
  const count = Math.floor(Number(every));
  return {
    unit,
    from,
    every: unit !== "weekday" && count >= 1 ? Math.min(count, 999) : 1,
  };
}
