"use strict";

(() => {
  const status = document.getElementById("app-status");
  if (status) status.textContent = "Early development";

  // Registration is progressive enhancement; the preview remains usable if it fails.
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }, { once: true });
  }
})();
