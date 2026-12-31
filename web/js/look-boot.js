// File: look-boot.js
// Purpose: Apply the visitor's saved look before anything is drawn, so another
//          look never flashes first. Loaded at the top of every page, ahead of
//          the styles. A name that css/looks.css does not know shows Classic.
// Author: Colile

(() => {
  const KEY = "c-lines.look"; // the same as LOOK_KEY in ui/storage.js
  const deviceIsDark = window.matchMedia("(prefers-color-scheme: dark)");

  function saved() {
    try {
      return JSON.parse(window.localStorage.getItem(KEY)) ?? {};
    } catch {
      return {};
    }
  }

  /** Show a look. Input: {board, pieces, page}; the saved one when left out. */
  window.applyLook = ({ board = "classic", pieces = "classic", page = "light" } = saved()) => {
    const shown = page === "auto" ? (deviceIsDark.matches ? "dark" : "light") : page;
    Object.assign(document.documentElement.dataset, { board, pieces, page: shown });
  };

  window.applyLook();
  deviceIsDark.addEventListener("change", () => window.applyLook());
  window.addEventListener("storage", (event) => { if (event.key === KEY) window.applyLook(); }); // changed in another tab
})();
