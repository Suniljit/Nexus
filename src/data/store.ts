// Where the data lives. The UI only knows the `Store` interface, so a cloud
// backed store can replace this one without changing any screen.
import { reduce, type Change } from "@/core/actions";
import { toDay } from "@/core/dates";
import { dataSchema, emptyData, type Data } from "@/core/model";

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
}

export const STORAGE_KEY = "nexus.data";

function parse(json: string): Data | null {
  try {
    const result = dataSchema.safeParse(JSON.parse(json));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

/** Keeps the data on this device, in the browser's storage. */
export function createLocalStore(storage: Storage): Store {
  const listeners = new Set<() => void>();

  function load(): Snapshot {
    const json = storage.getItem(STORAGE_KEY);
    if (json === null) return { data: emptyData(), problem: null };
    const data = parse(json);
    if (data) return { data, problem: null };
    // Never overwrite data we cannot read: set it aside first.
    const backup = `${STORAGE_KEY}.unreadable.${new Date().toISOString()}`;
    storage.setItem(backup, json);
    return {
      data: emptyData(),
      problem: `Saved data could not be read. A copy was kept under "${backup}".`,
    };
  }

  let snapshot = load();

  function publish(next: Snapshot) {
    snapshot = next;
    for (const listener of listeners) listener();
  }

  function save(data: Data) {
    let problem: string | null = null;
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      problem = "Could not save. Export a backup before closing Nexus.";
    }
    publish({ data, problem });
  }

  // Another window of the app saved: pick up its changes.
  function onStorage(event: StorageEvent) {
    if (event.key === STORAGE_KEY) publish(load());
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      if (listeners.size === 0) window.addEventListener("storage", onStorage);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          window.removeEventListener("storage", onStorage);
        }
      };
    },
    dispatch(change) {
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
      if (data) save(data);
      return data !== null;
    },
  };
}
