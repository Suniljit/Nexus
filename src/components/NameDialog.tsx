import { useState, type ReactNode } from "react";
import { DeleteButton } from "@/components/DeleteButton";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

/** Rename, and optionally delete, a project or a board column. */
export function NameDialog({
  title,
  name,
  deleteNote,
  onRename,
  onDelete,
  onClose,
  children,
}: {
  title: string;
  name: string;
  deleteNote: string;
  onRename: (name: string) => void;
  onDelete?: () => void;
  onClose: () => void;
  children?: ReactNode;
}) {
  const [text, setText] = useState(name);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>
          {onDelete ? `If you delete it: ${deleteNote}` : deleteNote}
        </DialogDescription>
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            onRename(text);
            onClose();
          }}
        >
          <Input
            aria-label="Name"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
            }}
          />
          {children}
          <div className="flex justify-between gap-2">
            {onDelete ? (
              <DeleteButton
                label="Delete"
                onDelete={() => {
                  onDelete();
                  onClose();
                }}
              />
            ) : (
              <span />
            )}
            <Button type="submit">Save</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
