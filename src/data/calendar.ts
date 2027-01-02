// Meetings from Apple Calendar, which only the Mac app can read. They are shown,
// never saved with the to-dos.
import { z } from "zod";

const calendarSchema = z.object({
  id: z.string(),
  title: z.string(),
  color: z.string(),
});

const meetingSchema = z.object({
  id: z.string(),
  calendarId: z.string(),
  title: z.string(),
  /** Milliseconds since 1970. */
  start: z.number(),
  end: z.number(),
  allDay: z.boolean(),
  location: z.string(),
  notes: z.string(),
});

const replySchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("ok"),
    calendars: z.array(calendarSchema),
    events: z.array(meetingSchema),
  }),
  /** macOS has not asked the user yet. */
  z.object({ status: z.literal("not-asked") }),
  z.object({ status: z.literal("denied") }),
]);

export type Calendar = z.infer<typeof calendarSchema>;
export type Meeting = z.infer<typeof meetingSchema>;
export type CalendarReply = z.infer<typeof replySchema> | { status: "failed" };

/** What the Mac app's preload script offers (see electron/preload.cts). */
export interface NexusCalendar {
  read: (day: string, request: boolean) => Promise<string>;
  openSettings: () => void;
}

declare global {
  interface Window {
    nexusCalendar?: NexusCalendar;
  }
}

export async function readMeetings(
  bridge: NexusCalendar,
  day: string,
  request: boolean,
): Promise<CalendarReply> {
  try {
    const json: unknown = JSON.parse(await bridge.read(day, request));
    return replySchema.parse(json);
  } catch {
    return { status: "failed" };
  }
}

/** All-day ones first, then by start time. */
export function sortMeetings(meetings: Meeting[]): Meeting[] {
  return meetings.toSorted(
    (a, b) =>
      Number(b.allDay) - Number(a.allDay) ||
      a.start - b.start ||
      a.end - b.end ||
      a.title.localeCompare(b.title),
  );
}

// Which calendars are switched off is a choice about this Mac, so it is kept
// beside the data rather than in it.
const HIDDEN_KEY = "nexus.calendars.hidden";

export function loadHidden(storage: Storage): string[] {
  try {
    return z
      .array(z.string())
      .parse(JSON.parse(storage.getItem(HIDDEN_KEY) ?? "[]"));
  } catch {
    return [];
  }
}

export function saveHidden(storage: Storage, ids: string[]): void {
  storage.setItem(HIDDEN_KEY, JSON.stringify(ids));
}
