// File: encoding.js
// Purpose: Turn a position into the input planes a network was trained on: 10 for
//          the older networks, 12 for points networks trained from 2027.
// Author: Colile

import { CELLS, EMPTY, otherPlayer } from "../engine/board.js";
import { pointsGained, runs, winningCells } from "../engine/lines.js";

export const POINTS_PLANES = 12; // the version with points per cell
const POINTS_SCALE = 0.25; // as in src/game/encoding.py

/**
 * Encode a position from the point of view of the player to move.
 * Inputs: position; count - how many planes the network expects, 10 or 12.
 * Output: Float32Array of count * CELLS values. Plane order must stay the same
 * as state_to_tensor() in src/game/encoding.py: own, theirs, empty, own threes,
 * their threes, progress, own open fours, their open fours, wins, blocks, and
 * with 12 also the points each empty cell adds for the mover and for the other side.
 */
export function encode({ grid, toMove, moves }, count) {
  const planes = new Float32Array(count * CELLS);
  const foe = otherPlayer(toMove);
  const mark = (plane, cells) => cells.forEach((cell) => { planes[plane * CELLS + cell] = 1; });

  for (let cell = 0; cell < CELLS; cell++) {
    const plane = grid[cell] === toMove ? 0 : grid[cell] === foe ? 1 : 2;
    planes[plane * CELLS + cell] = 1;
  }
  planes.fill(moves.length / CELLS, 5 * CELLS, 6 * CELLS);

  // The older networks learned with a fault: once a player has a four, every
  // empty cell counts as "wins now". They must keep seeing what they learned with.
  const faulty = count !== POINTS_PLANES;
  [toMove, foe].forEach((player, n) => {
    const lines = runs(grid, player);
    lines.forEach(({ cells, open }) => {
      if (cells.length === 3) mark(3 + n, cells);
      if (cells.length === 4 && open) mark(6 + n, cells);
    });
    if (faulty && lines.some((line) => line.cells.length >= 4)) {
      for (let cell = 0; cell < CELLS; cell++) if (grid[cell] === EMPTY) mark(8 + n, [cell]);
    } else {
      mark(8 + n, winningCells(grid, player));
    }
    if (count === POINTS_PLANES) {
      for (let cell = 0; cell < CELLS; cell++) {
        if (grid[cell] === EMPTY) planes[(10 + n) * CELLS + cell] = pointsGained(grid, cell, player) * POINTS_SCALE;
      }
    }
  });
  return planes;
}
