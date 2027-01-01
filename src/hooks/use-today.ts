import { useEffect, useState } from "react";
import { toDay } from "@/core/dates";

/** The current day, kept right when the app stays open past midnight. */
export function useToday() {
  const [today, setToday] = useState(() => toDay(new Date()));
  useEffect(() => {
    const check = () => {
      setToday(toDay(new Date()));
    };
    const timer = window.setInterval(check, 30_000);
    window.addEventListener("focus", check);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, []);
  return today;
}
