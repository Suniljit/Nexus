// Where the data lives. The UI only knows the `Store` interface, so a cloud
// backed store can replace this one without changing any screen.
import { reduce, type Change } from "@/core/actions";
import { toDay } from "@/core/dates";
import { dataSchema, emptyData, type Data } from "@/core/model";
import type { Backend } from "./backend";

export interface Snapshot {
  data: Data;
  /** Something the user needs to know about saving or loading. */
  problem: string | null;
}

export interface Store {
  getSnapshot: () => Snapshot;
  subscribe: (listener: () => void) => () => void;
  dispatch: (change: Change) => void;
  exportJson: () => string;
  /** Replaces everything. Returns false if the text is not a Nexus backup. */
  importJson: (json: string) => boolean;
  /** Show the data file and its backups, where there is one. */
  reveal?: () => void;
}

function parse(json: string): Data | null {
  try {
    const result = dataSchema.safeParse(JSON.parse(json));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

/** Keeps the data on this device. */
export function createLocalStore(backend: Backend): Store {
  const listeners = new Set<() => void>();
  let unwatch: (() => void) | undefined;
  // Set when saved data exists that we could neither read nor set aside.
  // Nothing may be written then, or it would be lost.
  let locked = false;

  function load(): Snapshot {
    locked = false;
    try {
      const json = backend.read();
      if (json === null) return { data: emptyData(), problem: null };
      const data = parse(json);
      if (data) return { data, problem: null };
      // Never overwrite data we cannot read: set it aside first.
      const kept = backend.keep("unreadable");
      return {
        data: emptyData(),
        problem: `Saved data could not be read. A copy was kept at "${kept}".`,
      };
    } catch {
      locked = true;
      return {
        data: emptyData(),
        problem:
          "Saved data could not be opened, so changes are switched off to protect it. Restart Nexus to try again.",
      };
    }
  }

  let snapshot = load();

  function publish(next: Snapshot) {
    snapshot = next;
    for (const listener of listeners) listener();
  }

  function save(data: Data) {
    let problem: string | null = null;
    try {
      backend.write(JSON.stringify(data));
    } catch {
      problem = "Could not save. Export a backup before closing Nexus.";
    }
    publish({ data, problem });
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      // Another window of the app saved: pick up its changes.
      unwatch ??= backend.watch(() => {
        publish(load());
      });
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          unwatch?.();
          unwatch = undefined;
        }
      };
    },
    dispatch(change) {
      if (locked) return;
      const now = new Date();
      const data = reduce(snapshot.data, {
        ...change,
        at: now.toISOString(),
        today: toDay(now),
      });
      if (data !== snapshot.data) save(data);
    },
    exportJson: () => JSON.stringify(snapshot.data, null, 2),
    importJson(json) {
      const data = parse(json);
      if (!data || locked) return false;
      try {
        if (backend.read() !== null) backend.keep("before-import");
      } catch {
        return false;
      }
      save(data);
      return true;
    },
    ...(backend.reveal ? { reveal: backend.reveal } : {}),
  };
}
