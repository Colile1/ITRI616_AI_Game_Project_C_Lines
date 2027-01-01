// File: progress-page.js
// Purpose: Wire the "Your progress" page: results, puzzles, moving to another
//          device and deleting.
// Author: Colile

import { puzzleDate, streak, todaysNumber } from "./ui/puzzle.js";
import { makeQr, qrPath } from "./ui/qr.js";
import { sendLink } from "./ui/friend.js";
import { deleteAll, loadPuzzles, loadRecord, openStore } from "./ui/storage.js";
import { addProgress, isProgress, packProgress, readProgress, totals } from "./ui/transfer.js";

const DAYS_SHOWN = 28;
const byId = (id) => document.getElementById(id);
const store = openStore();
let config = null;
let arriving = null; // progress from a link, waiting for a yes

const say = (text, kind = "info") => showBanner(byId("page-banner"), text, kind);
const count = (n, one, many = `${one}s`) => `${n.toLocaleString("en")} ${n === 1 ? one : many}`;

/** Build an element with text. */
function make(tag, className, text) {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  return el;
}

function drawStats(record, puzzles) {
  const { games, won, solved } = totals({ record, puzzles });
  const facts = [[games, "games finished"], [won, "games won"], [solved, "puzzles solved"], [streak(puzzles, todaysNumber()), "puzzle days in a row"]];
  byId("stats").replaceChildren(...facts.map(([value, label]) => {
    const tile = make("div", "stat-tile", "");
    tile.append(make("div", "stat-value", value.toLocaleString("en")), make("div", "stat-label", label));
    return tile;
  }));
  byId("empty").hidden = games + Object.keys(puzzles).length > 0;
}

/** Results against every opponent, and who to beat next. */
function drawOpponents(record) {
  const box = byId("opponents");
  clearChildren(box);
  for (const [mode, { label }] of Object.entries(config.modes)) {
    const ladder = config.opponents.filter((o) => o.mode === mode);
    const next = ladder.find((o) => !record[o.id]?.won);
    const rows = ladder.map((o) => {
      const { won, lost, drew } = { won: 0, lost: 0, drew: 0, ...record[o.id] };
      return { Opponent: o.label, Status: won ? "Beaten" : o === next ? "Beat this one next" : won + lost + drew ? "Not beaten yet" : "Not played yet", Won: won, Lost: lost, Drawn: drew };
    });
    const table = make("div", "table-scroll", "");
    Object.assign(table, { tabIndex: 0, role: "region", ariaLabel: `Results, ${label}` }); // so the keyboard can scroll it
    table.append(buildTable(rows));
    box.append(make("h3", "card-title", label), make("p", "hint", next ? `Next to beat: ${next.name}.` : "You have beaten every opponent in this game."), table);
  }
}

/** The last four weeks of puzzles, one square per day, with the result in words. */
function drawDays(puzzles) {
  const today = todaysNumber();
  const first = Math.max(1, today - DAYS_SHOWN + 1);
  byId("days").replaceChildren(...Array.from({ length: today - first + 1 }, (_, n) => {
    const number = first + n, result = puzzles[number];
    const words = !result ? "Open" : result.helped ? "With help" : result.onTime ? "Solved" : "Solved later";
    const day = make("a", `day${result && !result.helped ? " done" : ""}`, "");
    day.href = `puzzle.html#${number}`;
    day.append(make("span", "day-date", puzzleDate(number, undefined, true)), make("span", "day-result", words));
    const item = make("li", "", "");
    item.append(day);
    return item;
  }));
}

function draw() {
  const record = loadRecord(store), puzzles = loadPuzzles(store);
  drawStats(record, puzzles);
  drawDays(puzzles);
  if (config) drawOpponents(record);
}

/** The link that carries this device's progress. */
function progressLink() {
  const url = new URL("progress.html", window.location.href);
  url.hash = packProgress(store);
  return url.href;
}

function showLink() {
  const link = progressLink();
  const rows = makeQr(link);
  byId("qr").hidden = !rows;
  byId("qr-words").textContent = rows
    ? "Point the other device's camera at this code, or send yourself the link."
    : "Your progress is too long for a code that a camera can read. Send yourself the link instead.";
  if (rows) {
    const { path, size } = qrPath(rows);
    byId("qr").setAttribute("viewBox", `0 0 ${size} ${size}`);
    byId("qr-path").setAttribute("d", path);
  }
  byId("link-text").value = link;
  byId("link-block").hidden = false;
  byId("make-link").textContent = "Make it again";
}

async function sendMyLink() {
  const how = await sendLink(progressLink(), navigator, window.matchMedia("(pointer: coarse)").matches);
  if (how === "copied") say("Link copied. Open it on your other device.");
  if (how === "blocked") { byId("link-text").select(); say("Your browser does not allow copying here. Copy the marked link yourself."); }
}

/** Show what a link contains and ask before adding it. Output: false when it is damaged. */
function offer(fragment) {
  arriving = readProgress(fragment);
  byId("arrival").hidden = !arriving;
  if (!arriving) {
    say("This progress link is incomplete or damaged. Make a new one on the other device. Nothing here has changed.", "error");
    return false;
  }
  const { games, won, solved } = totals(arriving);
  byId("arrival-text").textContent = `The link contains ${count(games, "finished game")}, ${count(won, "win")} and ${count(solved, "solved puzzle")}.`;
  byId("arrival").scrollIntoView({ block: "nearest" });
  byId("add").focus();
  return true;
}

/** Take the progress out of the address bar, so that a reload does not ask again. */
function readAddress() {
  const { hash } = window.location;
  if (!isProgress(hash)) return;
  window.history.replaceState(null, "", window.location.pathname);
  clearChildren(byId("page-banner"));
  offer(hash);
}

function add() {
  const saved = addProgress(store, arriving);
  closeArrival();
  if (!saved) return say("This browser does not allow saving, so nothing was added.", "error");
  window.applyLook();
  draw();
  return say("Done. Your progress from the other device is added.");
}

function closeArrival() {
  arriving = null;
  byId("arrival").hidden = true;
}

function openPasted(event) {
  event.preventDefault();
  const text = byId("paste").value.trim();
  const at = text.indexOf("#");
  if (offer(at < 0 ? text : text.slice(at).split(/\s/)[0])) byId("paste").value = "";
}

function forgetEverything() {
  deleteAll(store);
  window.applyLook();
  byId("link-block").hidden = true;
  draw();
  say("Everything is deleted from this device.");
}

function bindControls() {
  byId("make-link").addEventListener("click", showLink);
  byId("send").addEventListener("click", sendMyLink);
  byId("add").addEventListener("click", add);
  byId("not-now").addEventListener("click", closeArrival);
  byId("paste-form").addEventListener("submit", openPasted);
  byId("delete").addEventListener("click", () => byId("delete-dialog").showModal());
  byId("delete-dialog").addEventListener("close", (event) => {
    if (event.target.returnValue === "delete") forgetEverything();
    event.target.returnValue = "";
  });
  window.addEventListener("hashchange", readAddress);
}

async function main() {
  bindControls();
  draw();
  readAddress();
  try {
    config = await apiCall("data/opponents.json");
    draw();
  } catch (err) {
    say(`The list of opponents did not load (${err.message}). Your results are safe. Reload the page to see them.`, "error");
  }
}

main();
