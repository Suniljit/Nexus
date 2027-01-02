// Dates typed in words, such as "fri", "next week", "12 jan" or "in 3 days".
import { addDays, addMonths, toDay, type Day } from "./dates";
import type { When } from "./model";

const WEEKDAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];
const MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];
const COUNT = /^(?:in |\+)?(\d{1,3}) ?(d|w|m|y|days?|weeks?|months?|years?)$/;

/** Which name `word` is, written in full or shortened to three letters or more. */
function indexOfName(names: string[], word: string): number {
  return word.length < 3 ? -1 : names.findIndex((n) => n.startsWith(word));
}

const weekday = (day: Day) => new Date(`${day}T00:00:00`).getDay();

/** The next one after today, never today itself. */
function nextWeekday(today: Day, wanted: number): Day {
  return addDays(today, ((wanted - weekday(today) + 6) % 7) + 1);
}

/** A real calendar date, or null for one such as 31 February. */
function exact(year: number, month: number, date: number): Day | null {
  const made = new Date(year, month, date);
  return made.getMonth() === month && made.getDate() === date
    ? toDay(made)
    : null;
}

/** With no year, the next time that date comes round. */
function calendar(
  today: Day,
  date: number,
  month: number,
  year: string | undefined,
): Day | null {
  if (year) return exact(Number(year), month, date);
  const now = Number(today.slice(0, 4));
  // Up to eight years on, which is the longest wait for 29 February.
  for (let next = now; next <= now + 8; next++) {
    const day = exact(next, month, date);
    if (day && day >= today) return day;
  }
  return null;
}

function tidy(text: string): string {
  return text.trim().toLowerCase().replaceAll(",", " ").replace(/\s+/g, " ");
}

/** Null if the words are not a date. "12/1" is 12 January. */
export function parseDate(text: string, today: Day): Day | null {
  const words = tidy(text);
  if (["today", "tod", "now", "tonight"].includes(words)) return today;
  if (["tomorrow", "tmr", "tmrw", "tom"].includes(words)) {
    return addDays(today, 1);
  }
  if (words === "next week") return nextWeekday(today, 1);
  if (words === "next month") {
    return addMonths(`${today.slice(0, 7)}-01`, 1);
  }
  if (words === "next year") {
    return `${String(Number(today.slice(0, 4)) + 1)}-01-01`;
  }
  if (words === "weekend" || words === "this weekend") {
    return nextWeekday(today, 6);
  }

  const count = COUNT.exec(words);
  if (count) {
    const number = Number(count[1]);
    switch (count[2]?.[0]) {
      case "d":
        return addDays(today, number);
      case "w":
        return addDays(today, 7 * number);
      case "m":
        return addMonths(today, number);
      default:
        return addMonths(today, 12 * number);
    }
  }

  const day = indexOfName(WEEKDAYS, words.replace(/^(next|this|on) /, ""));
  if (day !== -1) return nextWeekday(today, day);

  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(words);
  if (iso) return exact(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));

  const slash = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/.exec(words);
  if (slash) {
    return calendar(today, Number(slash[1]), Number(slash[2]) - 1, slash[3]);
  }

  // "12 jan", "12th january 2028" or "jan 12".
  const first = /^(\d{1,2})(?:st|nd|rd|th)? ([a-z]+)(?: (\d{4}))?$/.exec(words);
  const second = /^([a-z]+) (\d{1,2})(?:st|nd|rd|th)?(?: (\d{4}))?$/.exec(
    words,
  );
  const date = first?.[1] ?? second?.[2];
  const name = first?.[2] ?? second?.[1];
  if (date && name) {
    const month = indexOfName(MONTHS, name);
    if (month !== -1) {
      return calendar(today, Number(date), month, first?.[3] ?? second?.[3]);
    }
  }
  return null;
}

/** A date, or one of "this evening", "anytime", "someday" and "inbox". */
export function parseWhen(text: string, today: Day): When | null {
  const words = tidy(text);
  if (words === "anytime" || words === "someday" || words === "inbox") {
    return { kind: words };
  }
  if (["tonight", "evening", "this evening"].includes(words)) {
    return { kind: "date", date: today, evening: true };
  }
  const date = parseDate(words, today);
  // A start date in the past is a slip, not a plan.
  return date && date >= today ? { kind: "date", date, evening: false } : null;
}
