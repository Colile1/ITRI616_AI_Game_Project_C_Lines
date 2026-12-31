// File: greedy.js
// Purpose: Rule-based opponents with no learning. They are the yardstick the
//          trained networks are measured against.
// Author: Colile

import { emptyCells, otherPlayer } from "../engine/board.js";
import { longestThrough, pointsGained, winningCells } from "../engine/lines.js";

/** Pick one item. Inputs: items; random - function returning [0, 1). */
export const pickOne = (items, random) => items[Math.floor(random() * items.length)];

/** Every item sharing the highest value. */
export function allBest(items, valueOf) {
  const values = items.map(valueOf);
  const best = Math.max(...values);
  return items.filter((_, n) => values[n] >= best - 1e-9);
}

/** Points mode: every cell tied for worth most to either side right now. */
export function richestCells({ grid, toMove }) {
  const foe = otherPlayer(toMove);
  return allBest(emptyCells(grid), (cell) => pointsGained(grid, cell, toMove) + pointsGained(grid, cell, foe));
}

/** Points mode: take one of the richest cells. */
export const greedyPoints = (position, random) => pickOne(richestCells(position), random);

/** Four-in-a-row habits: win, else block, else extend the longest line. */
export function lineBuilder(position, random) {
  const { grid, toMove } = position;
  const urgent = urgentCell(position);
  return urgent ?? pickOne(allBest(emptyCells(grid), (cell) => longestThrough(grid, cell, toMove)), random);
}

/** The cell that wins at once, else the cell that stops a loss, else null. */
export function urgentCell({ grid, toMove }) {
  return winningCells(grid, toMove)[0] ?? winningCells(grid, otherPlayer(toMove))[0] ?? null;
}
