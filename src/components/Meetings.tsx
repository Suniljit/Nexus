import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  loadHidden,
  saveHidden,
  sortMeetings,
  type Calendar,
  type Meeting,
} from "@/data/calendar";
import type { Day } from "@/core/dates";
import { useMeetings } from "@/hooks/use-meetings";
import { cn } from "@/lib/utils";

const time = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
});

function when(meeting: Meeting): string {
  if (meeting.allDay) return "All day";
  return `${time.format(meeting.start)} to ${time.format(meeting.end)}`;
}

function MeetingRow({
  meeting,
  color,
  over,
}: {
  meeting: Meeting;
  color: string;
  over: boolean;
}) {
  const [open, setOpen] = useState(false);
  const title = meeting.title || "Untitled meeting";
  const line = (
    <>
      <span className="w-28 shrink-0 text-muted-foreground tabular-nums">
        {when(meeting)}
      </span>
      <span
        className="min-w-0 border-l-3 pl-2.5"
        style={{ borderColor: color }}
      >
        {title}{" "}
        <span className="text-muted-foreground">{meeting.location}</span>
      </span>
    </>
  );

  return (
    <li className={cn(over && "opacity-50")}>
      {meeting.notes ? (
        <button
          type="button"
          className="flex w-full gap-3 py-1 text-left"
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
          }}
        >
          {line}
        </button>
      ) : (
        <div className="flex gap-3 py-1">{line}</div>
      )}
      {open && (
        <p className="mb-2 ml-31 break-words whitespace-pre-wrap text-muted-foreground">
          {meeting.notes}
        </p>
      )}
    </li>
  );
}

function Calendars({
  calendars,
  hidden,
  onToggle,
}: {
  calendars: Calendar[];
  hidden: string[];
  onToggle: (id: string, show: boolean) => void;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="xs" className="-ml-2 self-start">
          Calendars
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Calendars</DialogTitle>
        <DialogDescription>
          Meetings from the ticked calendars show in Today.
        </DialogDescription>
        <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto">
          {calendars.map((calendar) => (
            <li key={calendar.id}>
              <label className="flex items-center gap-2">
                <Checkbox
                  checked={!hidden.includes(calendar.id)}
                  onCheckedChange={(checked) => {
                    onToggle(calendar.id, checked === true);
                  }}
                />
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: calendar.color }}
                />
                {calendar.title}
              </label>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

/** The day's meetings, above the to-dos. Nothing at all in the web app. */
export function Meetings({ day }: { day: Day }) {
  const { reply, now, allow, openSettings } = useMeetings(day);
  const [hidden, setHidden] = useState(() => loadHidden(window.localStorage));

  if (!reply) return null;
  if (reply.status === "not-asked") {
    return (
      <Button
        variant="outline"
        size="sm"
        className="self-start"
        onClick={allow}
      >
        Show meetings from Apple Calendar
      </Button>
    );
  }
  if (reply.status === "denied") {
    return (
      <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
        <span>
          Nexus is not allowed to read your calendar. Give it full access in
          System Settings, then reopen Nexus.
        </span>
        <Button variant="outline" size="xs" onClick={openSettings}>
          Open System Settings
        </Button>
      </div>
    );
  }
  if (reply.status === "failed") {
    return (
      <p className="text-muted-foreground">Could not read Apple Calendar.</p>
    );
  }

  const meetings = sortMeetings(
    reply.events.filter((event) => !hidden.includes(event.calendarId)),
  );
  const colors = new Map(reply.calendars.map((c) => [c.id, c.color]));

  return (
    <section aria-label="Meetings" className="flex flex-col gap-1">
      {meetings.length === 0 ? (
        <p className="text-muted-foreground">No meetings today.</p>
      ) : (
        <ul>
          {meetings.map((meeting) => (
            <MeetingRow
              // Each time a repeating meeting occurs it has the same id.
              key={`${meeting.id}@${String(meeting.start)}`}
              meeting={meeting}
              color={colors.get(meeting.calendarId) ?? "gray"}
              over={!meeting.allDay && meeting.end <= now}
            />
          ))}
        </ul>
      )}
      <Calendars
        calendars={reply.calendars}
        hidden={hidden}
        onToggle={(id, show) => {
          const next = show
            ? hidden.filter((other) => other !== id)
            : [...hidden, id];
          setHidden(next);
          saveHidden(window.localStorage, next);
        }}
      />
    </section>
  );
}
