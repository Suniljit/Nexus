import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/App";
import { QuickCapture } from "@/components/QuickCapture";
import { browserBackend, fileBackend } from "@/data/backend";
import { createLocalStore } from "@/data/store";
import "@/index.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

const { nexusFile, nexusCapture, localStorage } = window;
const store = createLocalStore(
  nexusFile
    ? fileBackend(nexusFile, localStorage)
    : browserBackend(localStorage),
);

createRoot(root).render(
  <StrictMode>
    {nexusCapture && window.location.hash === "#/capture" ? (
      <QuickCapture store={store} capture={nexusCapture} />
    ) : (
      <App store={store} />
    )}
  </StrictMode>,
);
