// Quick capture: a keyboard shortcut that works in every app opens a small
// window for typing a to-do.
import { BrowserWindow, globalShortcut, screen } from "electron";

const SHORTCUT = "Control+Shift+Space";
const WIDTH = 560;
const HEIGHT = 130;

export function createCapture(url: string, preload: string) {
  let window: BrowserWindow | null = null;
  let registered = false;

  function create(): BrowserWindow {
    const created = new BrowserWindow({
      width: WIDTH,
      height: HEIGHT,
      show: false,
      frame: false,
      resizable: false,
      fullscreenable: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      // A panel takes the keyboard without bringing the rest of Nexus
      // forward, so closing it returns to the app that was in use.
      ...(process.platform === "darwin" ? { type: "panel" } : {}),
      webPreferences: { sandbox: true, contextIsolation: true, preload },
    });
    created.setVisibleOnAllWorkspaces(true, {
      visibleOnFullScreen: true,
      skipTransformProcessType: true,
    });
    created.webContents.on("will-navigate", (event) => {
      event.preventDefault();
    });
    // Clicking elsewhere puts it away; what was typed is still there.
    created.on("blur", () => {
      created.hide();
    });
    created.on("closed", () => {
      window = null;
    });
    return created;
  }

  function show(): BrowserWindow {
    const present = (shown: BrowserWindow) => {
      // On the screen being looked at, a little above the middle.
      const { workArea } = screen.getDisplayNearestPoint(
        screen.getCursorScreenPoint(),
      );
      shown.setPosition(
        Math.round(workArea.x + (workArea.width - WIDTH) / 2),
        Math.round(workArea.y + workArea.height / 4),
      );
      shown.show();
      shown.focus();
    };
    if (window) {
      present(window);
      return window;
    }
    const created = create();
    window = created;
    created.once("ready-to-show", () => {
      present(created);
    });
    void created.loadURL(url);
    return created;
  }

  return {
    show,
    register(): void {
      registered = globalShortcut.register(SHORTCUT, () => {
        if (window?.isVisible()) window.hide();
        else show();
      });
    },
    /** Null if another app already has the shortcut. */
    shortcut: () => (registered ? "\u2303\u21e7Space" : null),
    hide(): void {
      window?.hide();
    },
  };
}
