import { useCallback, useEffect, useRef, useState } from "react";
import { readMeetings, type CalendarReply } from "@/data/calendar";
import type { Day } from "@/core/dates";

const EVERY = 60_000;

/**
 * The day's meetings, read again every minute and on coming back to the window,
 * so that changes made in Calendar show up. Null until the first answer, and
 * always in the web app.
 */
export function useMeetings(day: Day) {
  const [bridge] = useState(() => window.nexusCalendar);
  const [result, setResult] = useState<{ day: Day; reply: CalendarReply }>();
  const [now, setNow] = useState(() => Date.now());
  // While macOS is asking, other reads would only say "not asked".
  const asking = useRef(false);

  const load = useCallback(
    async (request: boolean) => {
      if (!bridge || asking.current) return;
      asking.current = request;
      const reply = await readMeetings(bridge, day, request);
      if (request) asking.current = false;
      setNow(Date.now());
      setResult({ day, reply });
    },
    [bridge, day],
  );

  useEffect(() => {
    const refresh = () => {
      void load(false);
    };
    refresh();
    const timer = window.setInterval(refresh, EVERY);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [load]);

  return {
    reply: result?.day === day ? result.reply : null,
    now,
    allow: () => {
      void load(true);
    },
    openSettings: () => {
      bridge?.openSettings();
    },
  };
}
