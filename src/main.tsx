import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/App";
import { createLocalStore } from "@/data/store";
import "@/index.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

const store = createLocalStore(window.localStorage);

createRoot(root).render(
  <StrictMode>
    <App store={store} />
  </StrictMode>,
);
