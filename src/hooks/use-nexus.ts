import { createContext, useContext } from "react";
import type { Change } from "@/core/actions";
import type { Day } from "@/core/dates";
import type { Data } from "@/core/model";

export interface Nexus {
  data: Data;
  today: Day;
  dispatch: (change: Change) => void;
  openTask: (id: string) => void;
}

export const NexusContext = createContext<Nexus | null>(null);

export function useNexus(): Nexus {
  const nexus = useContext(NexusContext);
  if (!nexus) throw new Error("useNexus needs a NexusContext");
  return nexus;
}
