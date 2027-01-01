// File: learn-page.js
// Purpose: Wire the "Learn to play" page: four exercises, one after the other.
// Author: Colile

import { EMPTY } from "./engine/board.js";
import { BoardView } from "./ui/board-view.js";
import { EXERCISES, answers, positionOf, tryCell } from "./ui/lesson.js";
import { playSound } from "./ui/sound.js";
import { openStore, saveSeen } from "./ui/storage.js";

const byId = (id) => document.getElementById(id);
const store = openStore();
let step = 0;
let solved = false;

const view = new BoardView(byId("board"), choose);

function show(grid, { text, line = [], last = [], hint = [] }) {
  view.draw({ grid, names: ["", "You", "Other side"], values: null, playable: !solved, marks: { line, last, hint } });
  byId("status").textContent = text;
  byId("next").hidden = !solved || step === EXERCISES.length - 1;
  byId("finish").hidden = !solved || step < EXERCISES.length - 1;
  byId("show").hidden = solved;
}

function open(wanted) {
  step = wanted;
  solved = false;
  const { title, task } = EXERCISES[step];
  byId("lesson-title").textContent = title;
  byId("lesson-step").textContent = `Exercise ${step + 1} of ${EXERCISES.length}`;
  byId("lesson-meter").style.width = `${(100 * step) / EXERCISES.length}%`;
  byId("previous").disabled = step === 0;
  show(positionOf(EXERCISES[step]).grid, { text: task });
}

function choose(cell) {
  const exercise = EXERCISES[step];
  if (positionOf(exercise).grid[cell] !== EMPTY) return;
  const { right, text, grid, line } = tryCell(exercise, cell);
  solved = right;
  playSound(right ? "score" : "move");
  show(grid, { text, line, last: right ? [cell] : [] });
  if (!right) return;
  byId("lesson-meter").style.width = `${(100 * (step + 1)) / EXERCISES.length}%`;
  if (step < EXERCISES.length - 1) return byId("next").focus({ preventScroll: true });
  saveSeen(store);
  byId("finish").scrollIntoView({ block: "nearest" }); // on a phone it is below the screen
  byId("finish-link").focus({ preventScroll: true });
}

byId("next").addEventListener("click", () => open(step + 1));
byId("previous").addEventListener("click", () => open(step - 1));
byId("show").addEventListener("click", () => {
  const exercise = EXERCISES[step];
  show(positionOf(exercise).grid, { text: "Play the marked cell.", hint: answers(exercise) });
});
controlsReady();
open(0);
