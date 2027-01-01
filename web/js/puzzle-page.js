// File: puzzle-page.js
// Purpose: Wire the Daily puzzle page together.
// Author: Colile

import { cellName } from "./engine/board.js";
import { decidingLine } from "./engine/rules.js";
import { BoardView } from "./ui/board-view.js";
import { Puzzle, numberFromLink, puzzleDate, resultText, shareText, streak, todaysNumber } from "./ui/puzzle.js";
import { playSound } from "./ui/sound.js";
import { loadPuzzles, openStore, savePuzzle } from "./ui/storage.js";

const SHAPES = ["", "solid disc", "ring"];
const byId = (id) => document.getElementById(id);
const store = openStore();
const today = todaysNumber();

let puzzles, view, puzzle;
let number = today;
let tries = 1;       // the current try counts
let helped = false;
let marked = null;   // the answer, once asked for
let message = "";

const goalText = () => {
  const moves = puzzle.left === 1 ? "now" : `within ${puzzle.left} moves`;
  return `You are the ${SHAPES[puzzle.solver]}. Get four in a row ${moves}, whatever the other side does.`;
};

function draw() {
  const { grid, moves } = puzzle.position;
  const names = ["", "", ""];
  names[puzzle.solver] = "You";
  names[3 - puzzle.solver] = "Other side";
  view.draw({
    grid, names, values: null, playable: !puzzle.solved,
    marks: { last: moves.slice(-1), hint: marked === null ? [] : [marked], line: puzzle.solved ? decidingLine(grid, puzzle.solver) : [] },
  });
  const results = loadPuzzles(store);
  const days = streak(results, today);
  byId("puzzle-title").textContent = `Puzzle ${number}, ${puzzleDate(number)}`;
  byId("status").textContent = [message, puzzle.solved ? "" : goalText()].filter(Boolean).join(" ");
  byId("streak").textContent = days > 0 ? `Days in a row: ${days}. Saved on this device only.` : "Solve today's puzzle to start a run of days.";
  byId("earlier-result").textContent = !puzzle.solved && results[number] ? `Your first result: ${resultText(results[number]).toLowerCase()}` : "";
  byId("answer").disabled = puzzle.solved;
  byId("share").hidden = !results[number];
  byId("previous").disabled = number === 1;
  byId("next").disabled = number === today;
}

/** Open a puzzle from the start. */
function open(wanted) {
  number = wanted;
  puzzle = new Puzzle(puzzles[(number - 1) % puzzles.length]);
  tries = 1;
  helped = false;
  marked = null;
  message = "";
  window.history.replaceState(null, "", number === today ? window.location.pathname : `#${number}`);
  clearChildren(byId("page-banner"));
  draw();
}

function choose(cell) {
  marked = null;
  if (!puzzle.attempt(cell)) {
    tries += 1;
    message = `${cellName(cell)} lets the other side escape.`;
  } else if (puzzle.solved) {
    message = resultText({ tries, helped });
    savePuzzle(store, number, { tries, helped, onTime: number === today });
  } else {
    message = `Good. They answered with ${cellName(puzzle.position.moves.at(-1))}.`;
  }
  playSound(puzzle.solved ? "won" : "move");
  draw();
}

function showAnswer() {
  helped = true;
  marked = puzzle.answer;
  message = `Play ${cellName(marked)}.`;
  draw();
}

async function share() {
  const link = new URL(window.location.href);
  link.hash = String(number);
  const text = shareText(number, loadPuzzles(store)[number], link.href);
  try {
    await navigator.clipboard.writeText(text);
    showBanner(byId("page-banner"), "Copied. Paste it into a message to a friend.", "info");
  } catch {
    showBanner(byId("page-banner"), text, "info");
  }
}

async function main() {
  try {
    puzzles = await apiCall("data/puzzles.json");
  } catch (err) {
    byId("status").textContent = "The puzzle could not load.";
    showBanner(byId("page-banner"), `The puzzles did not load (${err.message}). Reload the page to try again.`);
    return;
  }
  view = new BoardView(byId("board"), choose);
  byId("answer").addEventListener("click", showAnswer);
  byId("restart").addEventListener("click", () => open(number));
  byId("share").addEventListener("click", share);
  byId("previous").addEventListener("click", () => open(number - 1));
  byId("next").addEventListener("click", () => open(number + 1));
  window.addEventListener("hashchange", () => open(numberFromLink(window.location.hash, today)));
  controlsReady();
  open(numberFromLink(window.location.hash, today));
}

main();
