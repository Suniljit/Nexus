import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/App";
import { browserBackend, fileBackend } from "@/data/backend";
import { createLocalStore } from "@/data/store";
import "@/index.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

const { nexusFile, localStorage } = window;
const store = createLocalStore(
  nexusFile
    ? fileBackend(nexusFile, localStorage)
    : browserBackend(localStorage),
);

createRoot(root).render(
  <StrictMode>
    <App store={store} />
  </StrictMode>,
);
