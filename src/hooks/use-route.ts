import { useSyncExternalStore } from "react";

/** The fixed screens, in the order the sidebar lists them. */
export const VIEW_NAMES = [
  ["inbox", "Inbox"],
  ["today", "Today"],
  ["upcoming", "Upcoming"],
  ["anytime", "Anytime"],
  ["someday", "Someday"],
  ["board", "Board"],
  ["logbook", "Logbook"],
  ["activity", "Activity"],
] as const;

const VIEWS = [...VIEW_NAMES.map(([view]) => view), "project", "area"] as const;

export type View = (typeof VIEWS)[number];

function subscribe(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => {
    window.removeEventListener("hashchange", listener);
  };
}

/** The screen comes from the URL hash, such as "#/board/<projectId>". */
export function useRoute(): { view: View; id: string | null } {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  const [name, id] = hash.replace(/^#\//, "").split("/");
  const view = VIEWS.find((v) => v === name) ?? "today";
  return { view, id: id || null };
}
