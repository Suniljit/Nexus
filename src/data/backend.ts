// Where the saved text physically goes: a file in the Mac app, the browser's
// storage on the web.

/** What the Mac app's preload script offers (see electron/preload.cts). */
export interface NexusFile {
  read: () => string | null;
  write: (json: string) => void;
  keep: (reason: "unreadable" | "before-import") => string;
  reveal: () => void;
}

declare global {
  interface Window {
    nexusFile?: NexusFile;
  }
}

export interface Backend {
  /** Null if nothing was ever saved. Throws if it cannot be read. */
  read: () => string | null;
  write: (json: string) => void;
  /** Copy what is saved now aside, and say where it went. */
  keep: (reason: "unreadable" | "before-import") => string;
  /** Calls `listener` when another window saves. */
  watch: (listener: () => void) => () => void;
  /** Show the saved file and its backups. Only where there is a file. */
  reveal?: () => void;
}

export const STORAGE_KEY = "nexus.data";

export function browserBackend(storage: Storage): Backend {
  return {
    read: () => storage.getItem(STORAGE_KEY),
    write(json) {
      storage.setItem(STORAGE_KEY, json);
    },
    keep(reason) {
      const name = `${STORAGE_KEY}.${reason}.${new Date().toISOString()}`;
      storage.setItem(name, storage.getItem(STORAGE_KEY) ?? "");
      return name;
    },
    watch(listener) {
      const onStorage = (event: StorageEvent) => {
        if (event.key === STORAGE_KEY) listener();
      };
      window.addEventListener("storage", onStorage);
      return () => {
        window.removeEventListener("storage", onStorage);
      };
    },
  };
}

/**
 * The Mac app's file. The first version of the app saved to browser storage, so
 * anything found only there is moved into the file.
 */
export function fileBackend(file: NexusFile, old: Storage): Backend {
  function moveOldData(): string | null {
    const json = old.getItem(STORAGE_KEY);
    if (json === null) return null;
    file.write(json);
    // Renamed rather than removed: it stays as one more copy, and cannot come
    // back to life if the file is ever deleted.
    old.setItem(`${STORAGE_KEY}.moved-to-file`, json);
    old.removeItem(STORAGE_KEY);
    return json;
  }

  return {
    read: () => file.read() ?? moveOldData(),
    write: file.write,
    keep: file.keep,
    // The app allows one window and one copy, so nothing else writes the file.
    watch: () => () => undefined,
    reveal: file.reveal,
  };
}
