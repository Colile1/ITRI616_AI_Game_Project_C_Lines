// File: solver.js
// Purpose: Prove forced wins in first-to-four. Unlike the search opponent it
//          never guesses: a win is reported only when no reply can stop it.
// Author: Colile

import { EMPTY, emptyCells, otherPlayer } from "../engine/board.js";
import { SearchBoard } from "./search.js";

/** Run a check with a piece placed for a moment. */
function having(board, cell, player, check) {
  board.set(cell, player, 1);
  const result = check();
  board.set(cell, player, -1);
  return result;
}

/** Can the player, who has just moved, still win within n more moves whatever the reply is? */
function holds(board, player, n) {
  const foe = otherPlayer(player);
  const ready = board.finishers(player);
  if (ready.length >= 2) return true; // the other side can stop only one
  if (ready.length === 1) return having(board, ready[0], foe, () => canForce(board, player, n));
  if (n < 2 || !canForce(board, player, n)) return false; // no win even if the other side passes
  return emptyCells(board.grid).every((cell) => having(board, cell, foe, () => canForce(board, player, n)));
}

/** Moves worth trying: a threat to lose at once leaves only the block. */
function candidates(board, player) {
  const danger = board.finishers(otherPlayer(player));
  if (danger.length >= 2) return [];
  return danger.length ? danger : emptyCells(board.grid);
}

/** Can the player to move complete four in a row within n of their own moves? */
function canForce(board, player, n) {
  if (board.finishers(player).length) return true;
  if (n < 2) return false;
  return candidates(board, player).some((cell) => having(board, cell, player, () => holds(board, player, n - 1)));
}

/**
 * Every first move that wins by force.
 * Inputs: position; n - own moves allowed, counting the first.
 * Output: array of cells, empty when no win can be forced that fast.
 */
export function winningMoves({ grid, toMove }, n) {
  const board = new SearchBoard(grid);
  const ready = board.finishers(toMove);
  if (n === 1 || ready.length) return ready;
  return candidates(board, toMove).filter((cell) => having(board, cell, toMove, () => holds(board, toMove, n - 1)));
}

/** True when taking this cell keeps a win within n own moves, counting it. */
export function winsWith({ grid, toMove }, cell, n) {
  const board = new SearchBoard(grid);
  if (board.finishers(toMove).includes(cell)) return true;
  return n > 1 && candidates(board, toMove).includes(cell)
    && having(board, cell, toMove, () => holds(board, toMove, n - 1));
}

/** True when the player to move can force a win within n of their own moves. */
export function canWin({ grid, toMove }, n) {
  return grid.includes(EMPTY) && canForce(new SearchBoard(grid), toMove, n);
}
