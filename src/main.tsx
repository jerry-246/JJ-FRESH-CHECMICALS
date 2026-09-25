import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

console.log("[main] starting app");

const rootEl = document.getElementById("root");
if (!rootEl) {
  document.body.innerHTML = "<h1>Root element not found</h1>";
} else {
  try {
    createRoot(rootEl).render(
      <StrictMode>
        <App />
      </StrictMode>
    );
  } catch (e) {
    console.error("[main] React mount error:", e);
    rootEl.innerHTML = "<h1>App failed to load. See console.</h1>";
  }
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
    });
  });
}
