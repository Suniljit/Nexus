// The to-do data as a file on disk, with copies of earlier versions beside it.
// Plain Node, so it can be tested without Electron.
import fs from "node:fs";
import path from "node:path";

const FILE = "nexus-data.json";
const BACKUPS = "backups";
/** One copy is made per day of use, and this many are kept. */
export const DAILY_BACKUPS_KEPT = 30;

const DAILY = /^nexus-\d{4}-\d{2}-\d{2}\.json$/;

function localDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${String(date.getFullYear())}-${month}-${day}`;
}

const stamp = (date: Date) => date.toISOString().replaceAll(":", "-");

export function createDataFile(folder: string, now = () => new Date()) {
  const file = path.join(folder, FILE);
  const backups = path.join(folder, BACKUPS);

  function copyTo(name: string): string {
    fs.mkdirSync(backups, { recursive: true });
    const target = path.join(backups, name);
    fs.copyFileSync(file, target);
    return target;
  }

  /** Before the day's first change, keep the data as it was. */
  function backUpToday() {
    const name = `nexus-${localDay(now())}.json`;
    if (!fs.existsSync(file) || fs.existsSync(path.join(backups, name))) return;
    copyTo(name);
    const daily = fs
      .readdirSync(backups)
      .filter((f) => DAILY.test(f))
      .sort();
    for (const old of daily.slice(0, -DAILY_BACKUPS_KEPT)) {
      fs.rmSync(path.join(backups, old));
    }
  }

  return {
    path: file,

    /** Null only if there is no file yet. Any other failure throws. */
    read(): string | null {
      try {
        return fs.readFileSync(file, "utf8");
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      }
    },

    /**
     * Writes a temporary file and renames it over the old one, so that a crash
     * leaves either the old data or the new, never half of each.
     */
    write(json: string): void {
      fs.mkdirSync(folder, { recursive: true });
      backUpToday();
      const temporary = `${file}.tmp`;
      fs.writeFileSync(temporary, json, { flush: true });
      fs.renameSync(temporary, file);
    },

    /** Copy the current file aside under `reason`. Returns where it went. */
    keep(reason: "unreadable" | "before-import"): string {
      return copyTo(`${reason}-${stamp(now())}.json`);
    },
  };
}

export type DataFile = ReturnType<typeof createDataFile>;
