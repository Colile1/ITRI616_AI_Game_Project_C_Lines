// File: lines.js
// Purpose: Find runs of pieces and turn them into points and threats.
// Author: Colile

import { CELLS, DIRECTIONS, EMPTY, SIZE, inBounds, otherPlayer } from "./board.js";

export const POINTS_FOR_LENGTH = { 3: 0.25, 4: 1, 5: 2, 6: 3, 7: 4, 8: 5 };
export const FOUR = 4;

/** Points for one unbroken line of the given length. */
export const pointsForLength = (length) => POINTS_FOR_LENGTH[Math.min(length, SIZE)] ?? 0;

/**
 * Every unbroken line a player owns, longest possible, once per direction.
 * Output: array of {cells, open} where open says at least one end is empty.
 */
export function runs(grid, player) {
  const found = [];
  const owner = (row, col) => (inBounds(row, col) ? grid[row * SIZE + col] : -1);
  for (const [dr, dc] of DIRECTIONS) {
    for (let row = 0; row < SIZE; row++) {
      for (let col = 0; col < SIZE; col++) {
        const before = owner(row - dr, col - dc);
        if (owner(row, col) !== player || before === player) continue;
        const cells = [];
        let r = row, c = col;
        for (; owner(r, c) === player; r += dr, c += dc) cells.push(r * SIZE + c);
        found.push({ cells, open: before === EMPTY || owner(r, c) === EMPTY });
      }
    }
  }
  return found;
}

/** Total points a player's lines are worth. */
export function score(grid, player) {
  return runs(grid, player).reduce((sum, run) => sum + pointsForLength(run.cells.length), 0);
}

/** Lengths of the four lines that pass through a cell if the player owned it. */
export function lineLengthsThrough(grid, cell, player) {
  const row = Math.floor(cell / SIZE), col = cell % SIZE;
  return DIRECTIONS.map(([dr, dc]) => {
    const reach = (sign) => {
      let n = 0, r = row + sign * dr, c = col + sign * dc;
      for (; inBounds(r, c) && grid[r * SIZE + c] === player; r += sign * dr, c += sign * dc) n++;
      return n;
    };
    return [reach(-1), reach(1)];
  });
}

/** Cells of every scoring line that runs through a piece. Output: array of cells, each once. */
export function scoringCells(grid, cell) {
  const lines = runs(grid, grid[cell]).filter((run) => run.cells.includes(cell) && pointsForLength(run.cells.length) > 0);
  return [...new Set(lines.flatMap((run) => run.cells))];
}

/** Points a player gains by taking an empty cell. */
export function pointsGained(grid, cell, player) {
  return lineLengthsThrough(grid, cell, player).reduce((sum, [n1, n2]) =>
    sum + pointsForLength(n1 + n2 + 1) - pointsForLength(n1) - pointsForLength(n2), 0);
}

/** Longest line a player would own through a cell after taking it. */
export function longestThrough(grid, cell, player) {
  return Math.max(...lineLengthsThrough(grid, cell, player).map(([n1, n2]) => n1 + n2 + 1));
}

/** Empty cells where a player completes four in a row at once. */
export function winningCells(grid, player) {
  const cells = [];
  for (let cell = 0; cell < CELLS; cell++) {
    if (grid[cell] === EMPTY && longestThrough(grid, cell, player) >= FOUR) cells.push(cell);
  }
  return cells;
}

/** Threat layer for the player to move: cells that win, and cells that must be blocked. */
export function threats(grid, player) {
  return { win: winningCells(grid, player), block: winningCells(grid, otherPlayer(player)) };
}
