import path from "node:path";
import { pathToFileURL } from "node:url";
import { app, BrowserWindow, ipcMain, net, protocol, shell } from "electron";
import { resolveAppPath } from "./app-path.js";
import { CALENDAR_SETTINGS_URL, readCalendar } from "./calendar.js";
import { createCapture } from "./capture.js";
import { createDataFile, type DataFile } from "./data-file.js";

const APP_URL = "app://nexus/";
const webRoot = path.join(import.meta.dirname, "..", "dist");
const preload = path.join(import.meta.dirname, "preload.cjs");
const capture = createCapture(`${APP_URL}#/capture`, preload);
// Built from native/ (see package.json); the packaged app carries its own copy.
const calendarHelper = app.isPackaged
  ? path.join(process.resourcesPath, "nexus-calendar")
  : path.join(import.meta.dirname, "..", "native-out", "nexus-calendar");
let mainWindow: BrowserWindow | null = null;
// CI sets this to check that the packaged app starts and renders, then quits.
const smokeTest = process.env["NEXUS_SMOKE_TEST"] === "1";

protocol.registerSchemesAsPrivileged([
  {
    scheme: "app",
    privileges: { standard: true, secure: true, supportFetchAPI: true },
  },
]);

function handleData(data: DataFile, operation: unknown, argument: unknown) {
  switch (operation) {
    case "read":
      return data.read();
    case "write":
      if (typeof argument !== "string") break;
      data.write(argument);
      return null;
    case "keep":
      if (argument !== "unreadable" && argument !== "before-import") break;
      return data.keep(argument);
    case "reveal":
      shell.showItemInFolder(data.path);
      return null;
  }
  throw new Error("Unknown data request");
}

function serveData(): void {
  // In the user's Application Support folder on a Mac.
  const data = createDataFile(app.getPath("userData"));
  ipcMain.on("nexus:data", (event, operation, argument) => {
    try {
      if (!event.senderFrame?.url.startsWith(APP_URL)) {
        throw new Error("Refused");
      }
      event.returnValue = { value: handleData(data, operation, argument) };
      // The other window has to pick up what this one saved.
      if (operation === "write") {
        for (const other of BrowserWindow.getAllWindows()) {
          if (other.webContents !== event.sender) {
            other.webContents.send("nexus:changed");
          }
        }
      }
    } catch (error) {
      event.returnValue = { error: String(error) };
    }
  });
}

function serveCapture(): void {
  ipcMain.on("nexus:capture", (event, operation) => {
    const allowed = event.senderFrame?.url.startsWith(APP_URL) === true;
    if (allowed && operation === "hide") capture.hide();
    event.returnValue = allowed ? capture.shortcut() : null;
  });
}

function serveCalendar(): void {
  ipcMain.handle("nexus:calendar", (event, day, request) => {
    if (!event.senderFrame?.url.startsWith(APP_URL)) throw new Error("Refused");
    return readCalendar(calendarHelper, day, request);
  });
  ipcMain.handle("nexus:calendar-settings", (event) => {
    if (!event.senderFrame?.url.startsWith(APP_URL)) throw new Error("Refused");
    return shell.openExternal(CALENDAR_SETTINGS_URL);
  });
}

function createWindow(): void {
  const window = new BrowserWindow({
    width: 1100,
    height: 760,
    minWidth: 600,
    minHeight: 400,
    show: !smokeTest,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      preload,
    },
  });

  mainWindow = window;
  window.on("closed", () => {
    mainWindow = null;
    // The hidden capture window must not keep the app running elsewhere.
    if (process.platform !== "darwin") app.quit();
  });

  // Links open in the default browser; the app window never leaves the app.
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) void shell.openExternal(url);
    return { action: "deny" };
  });
  window.webContents.on("will-navigate", (event, url) => {
    if (!url.startsWith(APP_URL)) event.preventDefault();
  });

  if (smokeTest) void runSmokeTest(window);
  else void window.loadURL(APP_URL);
}

async function runSmokeTest(window: BrowserWindow): Promise<void> {
  const timeout = setTimeout(() => {
    app.exit(1);
  }, 30_000);
  try {
    await window.loadURL(APP_URL);
    // React renders after the load event, so wait for the heading to appear.
    await window.webContents.executeJavaScript(`
      new Promise((resolve) => {
        const check = () =>
          window.nexusFile && document.querySelector("h1")
            ? resolve()
            : setTimeout(check, 50);
        check();
      })
    `);
    // The calendar helper is in the package and runs. Without --request it
    // never asks for permission.
    await window.webContents.executeJavaScript(`
      window.nexusCalendar.read("2027-01-04", false).then((reply) => {
        const { status } = JSON.parse(reply);
        if (!["ok", "not-asked", "denied"].includes(status)) {
          throw new Error("Unexpected calendar status: " + status);
        }
      })
    `);
    // The quick capture window opens and renders too.
    await capture.show().webContents.executeJavaScript(`
      new Promise((resolve) => {
        const check = () =>
          document.querySelector('input[aria-label="New to-do"]')
            ? resolve()
            : setTimeout(check, 50);
        check();
      })
    `);
    console.log("Smoke test passed");
    clearTimeout(timeout);
    app.exit(0);
  } catch (error) {
    console.error(error);
    app.exit(1);
  }
}

// Two copies of the app would overwrite each other's changes.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!mainWindow) {
      createWindow();
      return;
    }
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  void app.whenReady().then(() => {
    protocol.handle("app", (request) => {
      const file = resolveAppPath(webRoot, request.url);
      if (!file) return new Response("Not found", { status: 404 });
      return net.fetch(pathToFileURL(file).toString());
    });

    serveData();
    serveCapture();
    serveCalendar();
    // The smoke test must not take the shortcut from a copy already running.
    if (!smokeTest) capture.register();
    createWindow();

    app.on("activate", () => {
      if (!mainWindow) createWindow();
    });
  });
}
