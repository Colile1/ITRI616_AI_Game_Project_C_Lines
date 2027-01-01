// File: look-panel.js
// Purpose: The Look and sound button in the top bar and its panel, on every page.
//          A choice shows at once and is remembered on this device.
// Author: Colile

import { SIZE } from "../engine/board.js";
import { BOARDS, PAGES, PIECES, THEMES, cleanLook, themeOf } from "./looks.js";
import { playSound } from "./sound.js";
import { loadLook, loadSound, openStore, saveLook, saveSound } from "./storage.js";

const SAMPLE = ["1..2", ".12.", "21.1"]; // pieces on the small sample boards
const PARTS = [["board", "Board", BOARDS], ["pieces", "Pieces", PIECES], ["page", "Page", PAGES]];
const store = openStore();

/** Build an element. Inputs: tag; properties to set; children. */
function make(tag, properties = {}, ...children) {
  const el = Object.assign(document.createElement(tag), properties);
  el.append(...children);
  return el;
}

/** A small board in a given look, drawn with the same styles as the real one. */
function sampleBoard() {
  const cells = SAMPLE.flatMap((line, row) => [...line].map((mark, col) => {
    const cell = make("span", { className: "cell" });
    cell.dataset.owner = Number(mark) || 0;
    cell.dataset.shade = (row + col) % 2 ? "b" : "a";
    cell.style.setProperty("--row", row % SIZE);
    cell.style.setProperty("--col", col % SIZE);
    return cell;
  }));
  const sample = make("span", { className: "look-sample" }, ...cells);
  sample.setAttribute("aria-hidden", "true");
  return sample;
}

function themeOption({ id, label, board, pieces, page }) {
  const radio = make("input", { type: "radio", name: "theme", value: id });
  const option = make("label", { className: "look-option" }, sampleBoard(), make("span", { className: "look-name" }, radio, label));
  Object.assign(option.dataset, { board, pieces, page });
  return option;
}

/** Let the phone's browser bar follow the page colour. */
function colourBrowserBar() {
  const colour = getComputedStyle(document.documentElement).getPropertyValue("--browser-bar").trim();
  document.querySelector('meta[name="theme-color"]').content = colour;
}

function buildPanel() {
  let look = cleanLook(loadLook(store));
  const themes = make("fieldset", { className: "look-themes" }, make("legend", { textContent: "Themes" }), ...THEMES.map(themeOption));
  const selects = PARTS.map(([part, , list]) => make("select", { id: `look-${part}`, name: part }, ...list.map(({ id, label }) => new Option(label, id))));
  const own = make("fieldset", {}, make("legend", { textContent: "Make your own" }),
    make("div", { className: "look-parts" }, ...PARTS.map(([part, label], n) =>
      make("div", { className: "field-group" }, make("label", { htmlFor: `look-${part}`, textContent: label }), selects[n]))));
  const sound = make("input", { type: "checkbox", id: "sound" });
  const sounds = make("fieldset", {}, make("legend", { textContent: "Sound" }),
    make("label", { className: "checkbox-item" }, sound, "Play quiet sounds for moves and results"));
  const title = make("h2", { className: "card-title", id: "look-title", textContent: "Look and sound" });
  const dialog = make("dialog", { className: "look-dialog" }, make("form", { method: "dialog" },
    make("div", { className: "card-head" }, title, make("button", { className: "btn-secondary", textContent: "Close" })),
    themes, own, sounds, make("p", { className: "hint", textContent: "Saved on this device only. A friend who opens your game link sees their own look." })));
  dialog.setAttribute("aria-labelledby", title.id);

  function show() {
    const theme = themeOf(look);
    themes.querySelectorAll("input").forEach((radio) => { radio.checked = radio.value === theme; });
    selects.forEach((select) => { select.value = look[select.name]; });
    sound.checked = loadSound(store);
    colourBrowserBar();
  }
  function choose(next) {
    look = next;
    saveLook(store, look);
    window.applyLook(look); // passed on, so it also works where saving is blocked
    show();
  }

  themes.addEventListener("change", (event) => {
    const { board, pieces, page } = THEMES.find((theme) => theme.id === event.target.value);
    choose({ board, pieces, page });
  });
  own.addEventListener("change", (event) => choose({ ...look, [event.target.name]: event.target.value }));
  sound.addEventListener("change", () => { saveSound(store, sound.checked); playSound("score"); });
  dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
  const refresh = () => { look = cleanLook(loadLook(store)); show(); };
  window.addEventListener("storage", refresh);
  show();
  return dialog;
}

const button = make("button", { type: "button", className: "btn-secondary look-button", textContent: "Look and sound" });
button.setAttribute("aria-haspopup", "dialog");
let dialog = null;
button.addEventListener("click", () => {
  if (!dialog) { // built when first needed: eight sample boards would slow down every page
    dialog = buildPanel();
    document.body.append(dialog);
  }
  dialog.showModal();
});
document.querySelector(".app-bar").append(button);
colourBrowserBar();
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", colourBrowserBar);
window.addEventListener("storage", colourBrowserBar);
