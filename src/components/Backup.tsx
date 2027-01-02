import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Store } from "@/data/store";
import { exportBackup, exportMarkdown } from "@/lib/export";

/** The data is only on this device: let it be saved out and brought back. */
export function Backup({ store }: { store: Store }) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [shortcut] = useState(() => window.nexusCapture?.shortcut());

  return (
    <div className="flex flex-col gap-1 text-xs text-muted-foreground">
      {shortcut !== undefined && (
        <span>
          {shortcut
            ? `Quick capture from any app: ${shortcut}`
            : "Quick capture is off: another app uses ⌃⇧Space."}
        </span>
      )}
      <span>
        {store.reveal
          ? "Saved on this Mac, with daily backups."
          : "Saved in this browser only."}
      </span>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="xs"
          onClick={() => {
            exportBackup(store.exportJson());
          }}
        >
          Export backup
        </Button>
        <Button
          variant="outline"
          size="xs"
          onClick={() => {
            exportMarkdown(store.getSnapshot().data);
          }}
        >
          Export Markdown
        </Button>
        <Button
          variant="outline"
          size="xs"
          onClick={() => {
            input.current?.click();
          }}
        >
          Import
        </Button>
        {store.reveal && (
          <Button variant="outline" size="xs" onClick={store.reveal}>
            Show data file
          </Button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-label="Backup file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          setFailed(false);
          if (file) void file.text().then(setPending);
        }}
      />
      {failed && (
        <span className="text-destructive">
          Could not import that file. Nothing changed.
        </span>
      )}
      {pending !== null && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setPending(null);
          }}
        >
          <DialogContent>
            <DialogTitle>Replace everything?</DialogTitle>
            <DialogDescription>
              Importing replaces all to-dos, areas, projects, columns and
              history on this device with the ones in the file. A copy of what
              you have now is kept first.
            </DialogDescription>
            <Button
              variant="destructive"
              onClick={() => {
                setFailed(!store.importJson(pending));
                setPending(null);
              }}
            >
              Replace with the backup
            </Button>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
