// The only door between the page and the computer: the data file, quick capture
// and reading the calendar. Sandboxed preload scripts have to be CommonJS, hence ".cts".
import electron = require("electron");

// The calls are synchronous, so that a change is on disk before the app moves
// on, even if it is being quit. The data is small.
function call(operation: string, argument?: string): unknown {
  const reply = electron.ipcRenderer.sendSync(
    "nexus:data",
    operation,
    argument,
  ) as { value?: unknown; error?: string };
  if (reply.error !== undefined) throw new Error(reply.error);
  return reply.value;
}

electron.contextBridge.exposeInMainWorld("nexusFile", {
  read: () => call("read"),
  write: (json: string) => call("write", json),
  keep: (reason: string) => call("keep", reason),
  reveal: () => call("reveal"),
  onChange: (listener: () => void) => {
    const handle = () => {
      listener();
    };
    electron.ipcRenderer.on("nexus:changed", handle);
    return () => {
      electron.ipcRenderer.removeListener("nexus:changed", handle);
    };
  },
});

electron.contextBridge.exposeInMainWorld("nexusCapture", {
  shortcut: () =>
    electron.ipcRenderer.sendSync("nexus:capture", "shortcut") as unknown,
  hide: () => {
    electron.ipcRenderer.sendSync("nexus:capture", "hide");
  },
});

electron.contextBridge.exposeInMainWorld("nexusCalendar", {
  read: (day: string, request: boolean) =>
    electron.ipcRenderer.invoke("nexus:calendar", day, request),
  openSettings: () => {
    void electron.ipcRenderer.invoke("nexus:calendar-settings");
  },
});
