import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Input } from "@/components/ui/input";
import type { Change } from "@/core/actions";
import { toDay } from "@/core/dates";
import type { NexusCapture } from "@/data/backend";
import type { Store } from "@/data/store";

/** The small window behind the Mac app's global shortcut. */
export function QuickCapture({
  store,
  capture,
}: {
  store: Store;
  capture: NexusCapture;
}) {
  const { problem } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const [text, setText] = useState("");
  const input = useRef<HTMLInputElement>(null);

  // The window is hidden and shown again, so take the cursor back each time.
  useEffect(() => {
    const focus = () => {
      input.current?.focus();
    };
    window.addEventListener("focus", focus);
    return () => {
      window.removeEventListener("focus", focus);
    };
  }, []);

  function add(forToday: boolean) {
    const id = crypto.randomUUID();
    const change: Change = {
      type: "task/add",
      id,
      title: text,
      ...(forToday
        ? {
            patch: {
              when: { kind: "date", date: toDay(new Date()), evening: false },
            },
          }
        : {}),
    };
    store.dispatch(change);
    const saved = store.getSnapshot();
    // Keep the window and the text if it could not be saved.
    if (saved.problem || !saved.data.tasks.some((t) => t.id === id)) return;
    setText("");
    capture.hide();
  }

  return (
    <form
      className="flex h-svh flex-col justify-center gap-2 p-4 text-sm"
      onSubmit={(event) => {
        event.preventDefault();
      }}
    >
      <Input
        ref={input}
        autoFocus
        className="h-11 text-base md:text-base"
        aria-label="New to-do"
        placeholder="New to-do"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
        }}
        onKeyDown={(event) => {
          // Enter also confirms a word being typed with an input method.
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Escape") {
            setText("");
            capture.hide();
          }
          if (event.key === "Enter" && text.trim()) {
            event.preventDefault();
            add(event.metaKey);
          }
        }}
      />
      {problem ? (
        <p role="alert" className="text-destructive">
          {problem}
        </p>
      ) : (
        <p className="text-muted-foreground">
          Return adds to Inbox, ⌘Return to Today, Esc cancels.
        </p>
      )}
    </form>
  );
}
