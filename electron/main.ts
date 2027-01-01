import path from "node:path";
import { pathToFileURL } from "node:url";
import { app, BrowserWindow, net, protocol, shell } from "electron";
import { resolveAppPath } from "./app-path.js";

const APP_URL = "app://nexus/";
const webRoot = path.join(import.meta.dirname, "..", "dist");
// CI sets this to check that the packaged app starts and renders, then quits.
const smokeTest = process.env["NEXUS_SMOKE_TEST"] === "1";

protocol.registerSchemesAsPrivileged([
  {
    scheme: "app",
    privileges: { standard: true, secure: true, supportFetchAPI: true },
  },
]);

function createWindow(): void {
  const window = new BrowserWindow({
    width: 1100,
    height: 760,
    minWidth: 600,
    minHeight: 400,
    show: !smokeTest,
    webPreferences: { sandbox: true, contextIsolation: true },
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
          document.querySelector("h1") ? resolve() : setTimeout(check, 50);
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

void app.whenReady().then(() => {
  protocol.handle("app", (request) => {
    const file = resolveAppPath(webRoot, request.url);
    if (!file) return new Response("Not found", { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
