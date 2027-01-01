import { useState, type ReactNode } from "react";
import { Input } from "@/components/ui/input";

/** "+ New thing" that turns into a text box. Enter adds, Escape closes. */
export function AddItem({
  label,
  onAdd,
  children,
}: {
  label: string;
  onAdd: (text: string) => void;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");

  if (!open) {
    return (
      <button
        type="button"
        className="self-start py-1 text-muted-foreground hover:text-foreground"
        onClick={() => {
          setOpen(true);
        }}
      >
        + {label}
      </button>
    );
  }

  const close = () => {
    setText("");
    setOpen(false);
  };

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!text.trim()) {
          close();
          return;
        }
        onAdd(text);
        setText("");
      }}
    >
      <Input
        autoFocus
        aria-label={label}
        placeholder={label}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") close();
        }}
        onBlur={() => {
          if (!text.trim() && !children) close();
        }}
      />
      {children}
    </form>
  );
}
