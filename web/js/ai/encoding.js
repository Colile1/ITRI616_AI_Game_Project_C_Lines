// File: encoding.js
// Purpose: Turn a position into the 10 input planes the network was trained on.
// Author: Colile

import { CELLS, EMPTY, otherPlayer } from "../engine/board.js";
import { runs, winningCells } from "../engine/lines.js";

export const PLANES = 10;

/**
 * Encode a position from the point of view of the player to move.
 * Output: Float32Array of PLANES * CELLS values. Plane order must stay the same
 * as state_to_tensor() in src/game/encoding.py: own, theirs, empty, own threes,
 * their threes, progress, own open fours, their open fours, wins, blocks.
 */
export function encode({ grid, toMove, moves }) {
  const planes = new Float32Array(PLANES * CELLS);
  const foe = otherPlayer(toMove);
  const mark = (plane, cells) => cells.forEach((cell) => { planes[plane * CELLS + cell] = 1; });

  for (let cell = 0; cell < CELLS; cell++) {
    const plane = grid[cell] === toMove ? 0 : grid[cell] === foe ? 1 : 2;
    planes[plane * CELLS + cell] = 1;
  }
  planes.fill(moves.length / CELLS, 5 * CELLS, 6 * CELLS);

  // Python marks a plane as "wins now" when ANY four exists after the move, so
  // once a player already has a four, every empty cell counts.
  [toMove, foe].forEach((player, n) => {
    const lines = runs(grid, player);
    lines.forEach(({ cells, open }) => {
      if (cells.length === 3) mark(3 + n, cells);
      if (cells.length === 4 && open) mark(6 + n, cells);
    });
    if (lines.some((line) => line.cells.length >= 4)) {
      for (let cell = 0; cell < CELLS; cell++) if (grid[cell] === EMPTY) mark(8 + n, [cell]);
    } else {
      mark(8 + n, winningCells(grid, player));
    }
  });
  return planes;
}
