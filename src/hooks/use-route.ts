import { useSyncExternalStore } from "react";

const VIEWS = [
  "today",
  "inbox",
  "upcoming",
  "anytime",
  "someday",
  "logbook",
  "board",
  "project",
] as const;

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
