// Apple Calendar, read through the helper program in native/. Nothing is kept:
// each request reads the calendar afresh.
import { execFile } from "node:child_process";

export const CALENDAR_SETTINGS_URL =
  "x-apple.systempreferences:com.apple.preference.security?Privacy_Calendars";
// The user may take a while to answer the permission question.
const ASKING_TIMEOUT = 10 * 60_000;
const READ_TIMEOUT = 20_000;

/** The helper's arguments for one local calendar day ("YYYY-MM-DD"). */
export function helperArguments(day: unknown, request: unknown): string[] {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) {
    throw new Error("Unknown calendar request");
  }
  const start = new Date(`${day}T00:00:00`);
  const end = new Date(start);
  // Not 24 hours: a day with a clock change is longer or shorter.
  end.setDate(end.getDate() + 1);
  const seconds = (date: Date) => String(date.getTime() / 1000);
  return [
    seconds(start),
    seconds(end),
    ...(request === true ? ["--request"] : []),
  ];
}

/** Resolves to the helper's JSON; the page checks its shape. */
export function readCalendar(
  helper: string,
  day: unknown,
  request: unknown,
): Promise<string> {
  const args = helperArguments(day, request);
  return new Promise((resolve, reject) => {
    execFile(
      helper,
      args,
      {
        timeout: request === true ? ASKING_TIMEOUT : READ_TIMEOUT,
        maxBuffer: 5 * 1024 * 1024,
      },
      (error, stdout) => {
        if (error) reject(new Error("Could not read Apple Calendar"));
        else resolve(stdout);
      },
    );
  });
}
