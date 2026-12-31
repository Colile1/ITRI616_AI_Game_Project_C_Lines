// File: search.js
// Purpose: Alpha-beta search for first-to-four. It keeps a running count of
//          pieces in every four-cell window, so scoring a position is instant.
// Author: Colile

import { CELLS, DIRECTIONS, EMPTY, SIZE, inBounds, otherPlayer } from "../engine/board.js";
import { FOUR } from "../engine/lines.js";

const WIN = 1e6;
const WINDOW_VALUE = [0, 1, 8, 40, WIN];

const windows = [];
const windowsAt = Array.from({ length: CELLS }, () => []);
for (const [dr, dc] of DIRECTIONS) {
  for (let cell = 0; cell < CELLS; cell++) {
    const row = Math.floor(cell / SIZE), col = cell % SIZE;
    if (!inBounds(row + 3 * dr, col + 3 * dc)) continue;
    const cells = [0, 1, 2, 3].map((n) => (row + n * dr) * SIZE + col + n * dc);
    cells.forEach((c) => windowsAt[c].push(windows.length));
    windows.push(cells);
  }
}

/** Mutable search board. counts[player][window] is the number of pieces there. */
export class SearchBoard {
  constructor(grid) {
    this.grid = new Int8Array(CELLS);
    this.counts = [null, new Uint8Array(windows.length), new Uint8Array(windows.length)];
    this.balance = 0; // positive favours player 1
    grid.forEach((player, cell) => { if (player) this.set(cell, player, 1); });
  }

  /** Worth of one window to player 1; a window both players touched is dead. */
  worth(w) {
    const n1 = this.counts[1][w], n2 = this.counts[2][w];
    return n1 && n2 ? 0 : WINDOW_VALUE[n1] - WINDOW_VALUE[n2];
  }

  /** Add (step 1) or remove (step -1) a piece and update the balance. */
  set(cell, player, step) {
    this.grid[cell] = step > 0 ? player : EMPTY;
    for (const w of windowsAt[cell]) {
      this.balance -= this.worth(w);
      this.counts[player][w] += step;
      this.balance += this.worth(w);
    }
  }

  /**
   * One pass over every window for moves that cannot wait.
   * Output: {win, blocks} - a cell that wins at once (or -1), and the cells the
   * player must take to stop the other side winning.
   */
  urgent(player) {
    const own = this.counts[player], foe = this.counts[otherPlayer(player)];
    const blocks = [];
    for (let w = 0; w < windows.length; w++) {
      if (own[w] + foe[w] !== FOUR - 1 || (own[w] && foe[w])) continue;
      const cell = windows[w].find((c) => this.grid[c] === EMPTY);
      if (own[w]) return { win: cell, blocks };
      if (!blocks.includes(cell)) blocks.push(cell);
    }
    return { win: -1, blocks };
  }

  /** Empty cells where the player completes four in a row at once. */
  finishers(player) {
    const own = this.counts[player], foe = this.counts[otherPlayer(player)];
    const cells = [];
    for (let w = 0; w < windows.length; w++) {
      if (own[w] !== FOUR - 1 || foe[w]) continue;
      const cell = windows[w].find((c) => this.grid[c] === EMPTY);
      if (!cells.includes(cell)) cells.push(cell);
    }
    return cells;
  }

  /** How much a cell matters to both sides; used to try good moves first. */
  interest(cell) {
    let total = 0;
    for (const w of windowsAt[cell]) {
      const n1 = this.counts[1][w], n2 = this.counts[2][w];
      if (!n1 || !n2) total += 1 + WINDOW_VALUE[n1] + WINDOW_VALUE[n2];
    }
    return total;
  }

  /** The empty cells that matter most, best first. */
  shortlist(limit) {
    const scored = [];
    for (let cell = 0; cell < CELLS; cell++) {
      if (this.grid[cell] === EMPTY) scored.push([this.interest(cell), cell]);
    }
    return scored.sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, limit).map(([, cell]) => cell);
  }
}

/**
 * Best move by iterative deepening. A node budget (not a clock) stops the
 * search, so the same position always gives the same answer on any device.
 * Inputs: position; options.depth - deepest level; options.nodes - budget;
 * options.width - moves tried per position.
 * Output: index of the chosen cell.
 */
export function searchMove({ grid, toMove }, { depth = 8, nodes = 20000, width = 12 } = {}) {
  const board = new SearchBoard(grid);
  let left = nodes;

  const value = (player, remaining, alpha, beta) => {
    if (--left < 0) return 0;
    const { win, blocks } = board.urgent(player);
    if (win >= 0) return WIN + remaining;
    if (remaining === 0) return player === 1 ? board.balance : -board.balance;
    const moves = blocks.length ? blocks : board.shortlist(width);
    if (!moves.length) return 0;
    for (const cell of moves) {
      board.set(cell, player, 1);
      const got = -value(otherPlayer(player), remaining - 1, -beta, -alpha);
      board.set(cell, player, -1);
      if (got > alpha) alpha = got;
      if (alpha >= beta || left < 0) break;
    }
    return alpha;
  };

  const { win, blocks } = board.urgent(toMove);
  if (win >= 0) return win;
  let order = blocks.length ? blocks : board.shortlist(CELLS);
  if (order.length === 1) return order[0];
  for (let level = 1; level <= depth; level++) {
    let alpha = -Infinity;
    const scored = [];
    for (const cell of order) {
      board.set(cell, toMove, 1);
      const got = -value(otherPlayer(toMove), level - 1, -Infinity, -alpha);
      board.set(cell, toMove, -1);
      if (left < 0) return order[0]; // unfinished level: keep the last full answer
      scored.push([got, cell]);
      if (got > alpha) alpha = got;
    }
    order = scored.sort((a, b) => b[0] - a[0]).map(([, cell]) => cell);
    if (Math.abs(alpha) >= WIN) break;
  }
  return order[0];
}
