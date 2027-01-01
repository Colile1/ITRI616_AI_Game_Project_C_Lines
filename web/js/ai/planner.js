// File: planner.js
// Purpose: Look several moves ahead in the points game. Each move is worth the
//          points it adds, minus the best the other side can then do.
// Author: Colile

import { EMPTY, centreDistance, emptyCells, otherPlayer } from "../engine/board.js";
import { pointsGained } from "../engine/lines.js";
import { allBest, pickOne } from "./greedy.js";

const SMALLEST_STEP = 0.25; // all scores are multiples of this, so a smaller loss than this is a tie

/** Cells worth considering: points for the mover, and points taken from the other side. */
export function shortlist(grid, player, width) {
  const foe = otherPlayer(player);
  return emptyCells(grid).map((cell) => {
    const gain = pointsGained(grid, cell, player);
    return { cell, gain, worth: gain + pointsGained(grid, cell, foe) };
  }).sort((a, b) => b.worth - a.worth || centreDistance(a.cell) - centreDistance(b.cell)).slice(0, width);
}

/** Best points lead the player can add from here, looking depth moves ahead. */
function lead(grid, player, depth, width, alpha, beta) {
  if (depth === 0) return 0;
  const moves = shortlist(grid, player, width);
  if (!moves.length) return 0;
  let best = -Infinity;
  for (const { cell, gain } of moves) {
    grid[cell] = player;
    const got = gain - lead(grid, otherPlayer(player), depth - 1, width, gain - beta, gain - alpha);
    grid[cell] = EMPTY;
    if (got > best) best = got;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

/**
 * What a move is worth: the points it adds minus the best the other side can
 * then do. Inputs: position; cell; options as in planPoints. Output: points.
 */
export function rateMove({ grid, toMove }, cell, { depth, width }) {
  const board = grid.slice();
  board[cell] = toMove;
  return pointsGained(grid, cell, toMove) - lead(board, otherPlayer(toMove), depth - 1, width, -Infinity, Infinity);
}

/** The most valuable move. Output: {cell, value}. */
export function bestMove(position, { depth, width }) {
  return shortlist(position.grid, position.toMove, width)
    .map(({ cell }) => ({ cell, value: rateMove(position, cell, { depth, width }) }))
    .reduce((a, b) => (b.value > a.value ? b : a));
}

/**
 * Find the best of some moves, and every move exactly as good. A move that
 * cannot reach the best so far is dropped early, which saves most of the work.
 * Inputs: position; moves - from shortlist; options as in planPoints.
 * Output: the best moves.
 */
export function bestOf({ grid, toMove }, moves, { depth, width }) {
  const board = grid.slice();
  let best = -Infinity;
  const rated = moves.map((move) => {
    board[move.cell] = toMove;
    const value = move.gain - lead(board, otherPlayer(toMove), depth - 1, width, -Infinity, move.gain - best + SMALLEST_STEP);
    board[move.cell] = EMPTY;
    best = Math.max(best, value);
    return { ...move, value };
  });
  return allBest(rated, (move) => move.value);
}

/**
 * Settle a tie: the most central cells, which keep more lines open. Taking the
 * cell worth more points now sounds wiser but loses two games in three to this
 * rule (docs/plans/004-network-guides-a-search.md).
 */
export const mostCentral = (moves) => allBest(moves, (move) => -centreDistance(move.cell));

/**
 * Choose a cell by looking ahead. Equal results go to mostCentral.
 * Inputs: position; options.depth - moves ahead; options.width - moves tried
 * at each step; random - function returning [0, 1).
 */
export function planPoints(position, { depth = 4, width = 8 } = {}, random) {
  const moves = shortlist(position.grid, position.toMove, width);
  return pickOne(mostCentral(bestOf(position, moves, { depth, width })), random).cell;
}
