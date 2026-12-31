// File: looks.test.mjs
// Purpose: Prove that every theme, and every mix of board, pieces and page, can
//          be read, and that no colour is fixed outside the theme file.
// Author: Colile

import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import { BOARDS, PAGES, PIECES, THEMES, cleanLook, themeOf } from "../../web/js/ui/looks.js";
import { loadLook, saveLook } from "../../web/js/ui/storage.js";

const web = new URL("../../web/", import.meta.url);
const read = (path) => readFileSync(new URL(path, web), "utf8");
const SHAPE = 3, TEXT = 4.5; // the usual minimum contrasts
const STRONGEST_RATING = 0.45; // as in .cell::after in game.css

/** Read looks.css. Output: {board: {wood: {"--cell-a": ...}}, pieces: ..., page: ...}. */
function readLooks() {
  const looks = { board: {}, pieces: {}, page: {} };
  const css = read("css/looks.css").replace(/\/\*[\s\S]*?\*\//g, "");
  for (const [, kind, name, body] of css.matchAll(/\[data-(\w+)="(\w+)"\]\s*\{([^}]*)\}/g)) {
    looks[kind][name] = Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, key, value]) => [key, value]));
  }
  return looks;
}

const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const luminance = (colour) => colour.map((v) => v / 255)
  .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  .reduce((sum, v, n) => sum + v * [0.2126, 0.7152, 0.0722][n], 0);
function contrast(one, two) {
  const [low, high] = [one, two].map((c) => luminance(typeof c === "string" ? rgb(c) : c)).sort((a, b) => a - b);
  return (high + 0.05) / (low + 0.05);
}
const blend = (under, over, share) => rgb(under).map((v, n) => v * (1 - share) + rgb(over)[n] * share);

const looks = readLooks();
const cellsOf = (board) => ["--cell-a", "--cell-b", "--cell-lit", "--cell-hover"].map((name) => [name, board[name]]);

/** Collect everything below its minimum, so one run shows all problems. */
function expectNone(problems) { assert.deepEqual(problems, []); }

test("the lists and the theme file hold the same names, and no value is missing", () => {
  for (const [kind, list] of [["board", BOARDS], ["pieces", PIECES], ["page", PAGES.filter((p) => p.id !== "auto")]]) {
    assert.deepEqual(Object.keys(looks[kind]).sort(), list.map((entry) => entry.id).sort());
    const [first, ...rest] = Object.values(looks[kind]).map((values) => Object.keys(values).sort());
    rest.forEach((names) => assert.deepEqual(names, first));
  }
  THEMES.forEach((theme) => assert.deepEqual(cleanLook(theme), { board: theme.board, pieces: theme.pieces, page: theme.page }));
});

test("every set of pieces stands out on every cell of every board", () => {
  const problems = [];
  for (const [boardName, board] of Object.entries(looks.board)) {
    for (const [cellName, cell] of cellsOf(board)) {
      for (const [setName, set] of Object.entries(looks.pieces)) {
        for (const piece of ["--p1", "--p2"]) {
          const best = Math.max(contrast(set[piece], cell), contrast(set[`${piece}-rim`], cell));
          if (best < SHAPE) problems.push(`${setName} ${piece} on ${boardName} ${cellName}: ${best.toFixed(1)}`);
        }
      }
    }
  }
  expectNone(problems);
});

test("marks stand out on every cell", () => {
  const problems = [];
  for (const [name, board] of Object.entries(looks.board)) {
    for (const [cellName, cell] of cellsOf(board)) {
      for (const mark of ["--mark-win", "--mark-block", "--mark-hint", "--mark-last"]) {
        const best = Math.max(contrast(board[mark], cell), contrast(board["--mark-rim"], cell));
        if (best < SHAPE) problems.push(`${mark} on ${name} ${cellName}: ${best.toFixed(1)}`);
      }
    }
  }
  expectNone(problems);
});

test("ratings and labels on the board can be read", () => {
  const problems = [];
  for (const [name, board] of Object.entries(looks.board)) {
    for (const cell of ["--cell-a", "--cell-b"]) {
      for (const share of [0, STRONGEST_RATING]) {
        const value = contrast(board["--cell-text"], blend(board[cell], board["--rate"], share));
        if (value < TEXT) problems.push(`rating on ${name} ${cell} at ${share}: ${value.toFixed(1)}`);
      }
    }
    if (board["--board-colour"] !== "transparent") {
      const value = contrast(board["--board-label"], board["--board-colour"]);
      if (value < TEXT) problems.push(`labels on ${name}: ${value.toFixed(1)}`);
    }
  }
  expectNone(problems);
});

test("text can be read on every page colour", () => {
  const pairs = [
    ...["--bg", "--surface", "--panel", "--track", "--accent-wash"].flatMap((under) => [["--text", under], ["--accent-strong", under]]),
    ...["--bg", "--surface", "--panel"].map((under) => ["--text-muted", under]),
    ["--accent", "--surface"], ["--on-accent", "--accent"], ["--on-accent", "--accent-strong"],
    ["--failed", "--error-wash"], ["--success", "--surface"], ["--warn", "--surface"],
  ];
  const problems = [];
  for (const [name, page] of Object.entries(looks.page)) {
    for (const [over, under] of pairs) {
      const value = contrast(page[over], page[under]);
      if (value < TEXT) problems.push(`${over} on ${under}, ${name}: ${value.toFixed(2)}`);
    }
    for (let n = 1; n <= 8; n++) {
      const value = contrast(page[`--series-${n}`], page["--surface"]);
      if (value < SHAPE) problems.push(`chart colour ${n}, ${name}: ${value.toFixed(2)}`);
    }
  }
  expectNone(problems);
});

test("no colour is fixed outside the theme file", () => {
  const files = readdirSync(web, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
    .map((entry) => `${entry.parentPath}/${entry.name}`.replaceAll("\\", "/").split("/web/").at(-1).replace(/^\/+/, ""))
    .filter((file) => /\.(js|css)$/.test(file) && file !== "css/looks.css");
  assert.ok(files.length > 20);
  const fixed = files.flatMap((file) => (read(file).match(/#[0-9a-f]{6}\b|\brgba?\(|["' ]#[0-9a-f]{3}\b/gi) ?? []).map((found) => `${file}: ${found}`));
  expectNone(fixed);
});

test("damaged or unknown choices fall back to Classic, one part at a time", () => {
  const classic = { board: "classic", pieces: "classic", page: "light" };
  for (const saved of [{}, { board: "lava" }, { board: 7, page: null }, { pieces: "__proto__" }]) assert.deepEqual(cleanLook(saved), classic);
  assert.deepEqual(cleanLook({ board: "wood", pieces: "lava" }), { ...classic, board: "wood" });
  assert.equal(themeOf(classic), "classic");
  assert.equal(themeOf({ ...classic, board: "wood" }), null);
});

/** Run look-boot.js as a page would. Output: the names it put on the page, and the device switch. */
function bootPage(data, deviceIsDark = false) {
  const dataset = {}, device = { matches: deviceIsDark, addEventListener: (name, run) => { device.change = run; } };
  const window = { localStorage: { getItem: (key) => data[key] ?? null }, matchMedia: () => device, addEventListener() {} };
  vm.runInNewContext(read("js/look-boot.js"), { window, document: { documentElement: { dataset } } });
  return { dataset, device };
}

test("a saved look is applied before the page is drawn", () => {
  const data = {};
  const store = { getItem: (key) => data[key] ?? null, setItem: (key, value) => { data[key] = value; } };
  const look = { board: "wood", pieces: "glass", page: "warm" };
  saveLook(store, look);
  assert.deepEqual(loadLook(store), look);
  assert.deepEqual({ ...bootPage(data).dataset }, look);
  for (const damaged of ["{broken", "null", "7"]) {
    assert.deepEqual({ ...bootPage({ "c-lines.look": damaged }).dataset }, { board: "classic", pieces: "classic", page: "light" });
  }
});

test("the page follows the device when asked to", () => {
  const data = { "c-lines.look": JSON.stringify({ page: "auto" }) };
  assert.equal(bootPage(data, false).dataset.page, "light");
  const { dataset, device } = bootPage(data, true);
  assert.equal(dataset.page, "dark");
  device.matches = false;
  device.change();
  assert.equal(dataset.page, "light");
});

test("every page applies the look first and offers the panel", () => {
  for (const page of readdirSync(web).filter((name) => name.endsWith(".html"))) {
    const html = read(page);
    assert.ok(html.indexOf("js/look-boot.js") > 0 && html.indexOf("js/look-boot.js") < html.indexOf("css/looks.css"), page);
    assert.match(html, /js\/ui\/look-panel\.js/, page);
  }
});
