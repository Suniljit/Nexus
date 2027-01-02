import { Input } from "@/components/ui/input";

/** A box for typing a date in words, showing how it was understood. */
export function TypedDate({
  label,
  text,
  read,
  onChange,
}: {
  label: string;
  text: string;
  /** What the words mean, or null if they are not a date. */
  read: string | null;
  onChange: (text: string) => void;
}) {
  return (
    <span className="flex flex-col gap-1 font-normal">
      <Input
        aria-label={label}
        placeholder="Or type: fri, 12 jan"
        value={text}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
      {text.trim() && (
        <span role="status" className="text-xs text-muted-foreground">
          {read ?? "Not a date yet"}
        </span>
      )}
    </span>
  );
}
