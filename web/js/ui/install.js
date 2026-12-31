// File: install.js
// Purpose: Offline play and the "Install" button.
// Author: Colile

const isInstalled = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

/** Ask the service worker to save every opponent. Only for installed games: it is a 2.5 MB download. */
async function saveNetworks() {
  const { active } = await navigator.serviceWorker.ready;
  active.postMessage("save-networks");
}

/**
 * Turn on offline play and offer installation where the browser allows it.
 * Input: button - hidden button, shown only when installing is possible.
 */
export function setUpInstall(button) {
  if (!("serviceWorker" in navigator)) return;
  // Without it the game still works online, so a refusal needs no message.
  navigator.serviceWorker.register("sw.js").then(() => { if (isInstalled()) return saveNetworks(); }).catch(() => {});

  let offer = null;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    offer = event;
    button.hidden = false;
  });
  button.addEventListener("click", () => {
    offer?.prompt();
    offer = null; // a browser lets each offer be used once
    button.hidden = true;
  });
  window.addEventListener("appinstalled", () => {
    button.hidden = true;
    saveNetworks();
  });
}
