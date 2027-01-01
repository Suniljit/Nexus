/** Calendar days are "YYYY-MM-DD" strings in the local time zone. */
export type Day = string;

export function toDay(date: Date): Day {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${String(date.getFullYear())}-${month}-${day}`;
}

function fromDay(day: Day): Date {
  return new Date(`${day}T00:00:00`);
}

export function addDays(day: Day, count: number): Day {
  const date = fromDay(day);
  date.setDate(date.getDate() + count);
  return toDay(date);
}

/** The same day of a later month, or its last day if it is shorter. */
export function addMonths(day: Day, count: number): Day {
  const date = fromDay(day);
  const wanted = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + count);
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(wanted, last));
  return toDay(date);
}

export function daysBetween(from: Day, to: Day): number {
  // Rounded, because a day with a clock change is not 24 hours long.
  return Math.round(
    (fromDay(to).getTime() - fromDay(from).getTime()) / 86_400_000,
  );
}

export function isWeekend(day: Day): boolean {
  return fromDay(day).getDay() % 6 === 0;
}

const long = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
});
const short = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
});

export function formatLong(day: Day): string {
  return long.format(fromDay(day));
}

/** "today", "tomorrow", or a short date such as "Fri 8 Jan". */
export function formatShort(day: Day, today: Day): string {
  if (day === today) return "today";
  if (day === addDays(today, 1)) return "tomorrow";
  const text = short.format(fromDay(day)).replace(",", "");
  return day.slice(0, 4) === today.slice(0, 4)
    ? text
    : `${text} ${day.slice(0, 4)}`;
}
