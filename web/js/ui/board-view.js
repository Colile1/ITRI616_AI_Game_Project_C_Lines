// File: board-view.js
// Purpose: Draw the board and report which cell was chosen, by mouse, touch or
//          keyboard. It knows nothing about rules or the AI.
// Author: Colile

import { CELLS, EMPTY, SIZE, cellName } from "../engine/board.js";

const MARKS = ["last", "line", "scored", "win", "block", "hint"];
const KEY_STEPS = { ArrowUp: -SIZE, ArrowDown: SIZE, ArrowLeft: -1, ArrowRight: 1 };

/** Build a div. Inputs: className; text; role. */
function div(className, text = "", role = null) {
  const el = document.createElement("div");
  el.className = className;
  el.textContent = text;
  if (role) el.setAttribute("role", role);
  return el;
}

/**
 * Rescale values so the best cell is 100 and the worst is 0. Raw values differ by
 * hundredths, which a reader cannot compare. Null (taken) cells stay null.
 */
export function relativeValues(values) {
  const known = values.filter((value) => value !== null);
  const worst = Math.min(...known), spread = Math.max(...known) - worst;
  return values.map((value) => (value === null ? null : spread === 0 ? 100 : Math.round(100 * (value - worst) / spread)));
}

/** Where the keyboard focus goes from a cell. Output: cell index, or null for other keys. */
export function nextFocus(cell, key) {
  const rowStart = cell - (cell % SIZE);
  if (key === "Home") return rowStart;
  if (key === "End") return rowStart + SIZE - 1;
  if (!(key in KEY_STEPS)) return null;
  const target = cell + KEY_STEPS[key];
  const staysInRow = target >= rowStart && target < rowStart + SIZE;
  if (Math.abs(KEY_STEPS[key]) === 1 && !staysInRow) return cell;
  return target >= 0 && target < CELLS ? target : cell;
}

export class BoardView {
  /** Inputs: root - the .board element; onChoose - called with a cell index. */
  constructor(root, onChoose) {
    this.cells = [];
    this.shown = new Int8Array(CELLS);
    const head = div("board-row", "", "presentation");
    head.append(div("board-label"));
    for (let col = 0; col < SIZE; col++) head.append(div("board-label", cellName(col)[0]));
    head.setAttribute("aria-hidden", "true");
    root.append(head);
    for (let row = 0; row < SIZE; row++) {
      const line = div("board-row", "", "row");
      const label = div("board-label", String(row + 1));
      label.setAttribute("aria-hidden", "true");
      line.append(label);
      for (let col = 0; col < SIZE; col++) line.append(this.makeCell(row * SIZE + col, onChoose));
      root.append(line);
    }
  }

  makeCell(cell, onChoose) {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("role", "gridcell");
    button.tabIndex = cell === 0 ? 0 : -1;
    const row = Math.floor(cell / SIZE), col = cell % SIZE;
    button.dataset.shade = (row + col) % 2 ? "b" : "a";
    button.style.setProperty("--row", row);
    button.style.setProperty("--col", col);
    button.addEventListener("click", () => {
      if (button.getAttribute("aria-disabled") !== "true") onChoose(cell);
    });
    button.addEventListener("focus", () => {
      this.cells.forEach((other) => { other.tabIndex = other === button ? 0 : -1; });
    });
    button.addEventListener("keydown", (event) => {
      const target = nextFocus(cell, event.key);
      if (target === null) return;
      event.preventDefault();
      this.cells[target].focus();
    });
    this.cells.push(button);
    return button;
  }

  /**
   * Draw a position.
   * Inputs: grid; playable - may the visitor move now; marks - {last, line, scored,
   * win, block, hint} arrays of cells; values - number per cell or null; names -
   * what to call each player, indexed by player number.
   */
  draw({ grid, playable, marks, values, names }) {
    const ratings = values && relativeValues(values);
    this.cells.forEach((button, cell) => {
      const owner = grid[cell];
      const active = MARKS.filter((mark) => marks[mark]?.includes(cell));
      const isNew = owner !== EMPTY && this.shown[cell] === EMPTY && marks.last?.includes(cell);
      button.dataset.owner = owner;
      button.setAttribute("aria-disabled", String(!playable || owner !== EMPTY));
      const rating = ratings?.[cell] ?? null;
      button.className = ["cell", ...active, isNew ? "dropped" : "", rating === null ? "" : "rated"].filter(Boolean).join(" ");
      button.textContent = rating ?? "";
      button.style.setProperty("--rating", ((rating ?? 0) / 100) ** 3); // cubed, so only good moves stand out
      button.setAttribute("aria-label", this.describe(cell, owner, active, rating, names));
    });
    this.shown = grid.slice();
  }

  /** Text a screen reader speaks for a cell. */
  describe(cell, owner, active, rating, names) {
    const words = { last: "last move", line: "deciding line", scored: "just scored", win: "wins now", block: "must block", hint: "suggested" };
    return [cellName(cell), owner === EMPTY ? "empty" : names[owner],
      ...active.map((mark) => words[mark]), rating === null ? "" : `network rating ${rating} of 100`]
      .filter(Boolean).join(", ");
  }
}
