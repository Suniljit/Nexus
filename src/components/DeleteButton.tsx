import { useState } from "react";
import { Button } from "@/components/ui/button";

/** Deleting takes a second click. */
export function DeleteButton({
  label,
  onDelete,
}: {
  label: string;
  onDelete: () => void;
}) {
  const [sure, setSure] = useState(false);
  return (
    <Button
      type="button"
      variant={sure ? "destructive" : "ghost"}
      onClick={() => {
        if (sure) onDelete();
        else setSure(true);
      }}
    >
      {sure ? "Click again to delete" : label}
    </Button>
  );
}
