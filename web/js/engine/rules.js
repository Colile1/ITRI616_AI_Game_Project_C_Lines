// File: rules.js
// Purpose: Decide whether a game is over and who won, for both modes.
// Author: Colile

import { EMPTY, MODE_FOUR, PLAYER_1, PLAYER_2, otherPlayer } from "./board.js";
import { FOUR, runs, score } from "./lines.js";

const TIE_BREAK_ROUNDS = 3;

/** The player with more points, or null when level. */
function leader(grid) {
  const gap = score(grid, PLAYER_1) - score(grid, PLAYER_2);
  if (gap === 0) return null;
  return gap > 0 ? PLAYER_1 : PLAYER_2;
}

/**
 * Settle a level score: each round removes the first piece of both players
 * (reading order) and recounts. Matches the Python engine's fixed choice.
 */
function tieBreak(grid) {
  const board = grid.slice();
  for (let round = 0; round < TIE_BREAK_ROUNDS; round++) {
    const second = board.indexOf(PLAYER_2), first = board.indexOf(PLAYER_1);
    if (first < 0 || second < 0) return null;
    board[second] = EMPTY;
    board[first] = EMPTY;
    const ahead = leader(board);
    if (ahead) return ahead;
  }
  return null;
}

/**
 * Result of a position.
 * Inputs: position; mode - one of the MODE_ constants.
 * Output: {over, winner, tieBreak}; winner is null for a draw or a live game.
 */
export function outcome(position, mode) {
  const { grid, toMove } = position;
  const full = !grid.includes(EMPTY);
  if (mode === MODE_FOUR) {
    const mover = otherPlayer(toMove);
    const won = runs(grid, mover).some((run) => run.cells.length >= FOUR);
    return { over: won || full, winner: won ? mover : null, tieBreak: false };
  }
  if (!full) return { over: false, winner: null, tieBreak: false };
  const ahead = leader(grid);
  return ahead
    ? { over: true, winner: ahead, tieBreak: false }
    : { over: true, winner: tieBreak(grid), tieBreak: true };
}

/** Cells to highlight at the end: the winner's longest line. */
export function decidingLine(grid, winner) {
  if (!winner) return [];
  const longest = runs(grid, winner).reduce((a, b) => (b.cells.length > a.cells.length ? b : a));
  return longest.cells.length >= 3 ? longest.cells : [];
}
