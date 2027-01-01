// When the next copy of a repeating to-do falls due.
import { addDays, addMonths, daysBetween, isWeekend, type Day } from "./dates";
import type { Repeat, Task } from "./model";

/** What the user chooses; the dates are worked out from the to-do. */
export type RepeatRule = Pick<Repeat, "every" | "unit" | "from">;

/** Begins a series at the to-do's date, else its deadline, else today. */
export function startRepeat(
  rule: RepeatRule,
  task: Pick<Task, "when" | "deadline">,
  today: Day,
): Repeat {
  const on =
    task.when.kind === "date" ? task.when.date : (task.deadline ?? today);
  return {
    every: rule.every,
    unit: rule.unit,
    from: rule.from,
    start: on,
    on,
    deadlineAfter: task.deadline ? daysBetween(on, task.deadline) : null,
  };
}

/** The date `count` steps after `date`. Not for weekdays. */
function step(date: Day, { unit, every }: Repeat, count: number): Day {
  switch (unit) {
    case "week":
      return addDays(date, 7 * every * count);
    case "month":
      return addMonths(date, every * count);
    case "year":
      return addMonths(date, 12 * every * count);
    default:
      return addDays(date, every * count);
  }
}

/**
 * The date of the next copy, for a to-do ticked off on `today`. On set dates,
 * that is the first one after this copy's which has not already passed, so
 * missed ones do not pile up.
 */
export function nextDate(repeat: Repeat, today: Day): Day {
  const yesterday = addDays(today, -1);
  const after =
    repeat.from === "completion"
      ? today
      : repeat.on > yesterday
        ? repeat.on
        : yesterday;

  if (repeat.unit === "weekday") {
    let date = addDays(after, 1);
    while (isWeekend(date)) date = addDays(date, 1);
    return date;
  }
  if (repeat.from === "completion") return step(today, repeat, 1);
  for (let count = 0; ; count++) {
    const date = step(repeat.start, repeat, count);
    if (date > after) return date;
  }
}
