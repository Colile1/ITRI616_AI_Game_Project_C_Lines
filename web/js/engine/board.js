// File: board.js
// Purpose: Board state for C_lines. A cell index is row * SIZE + column.
// Author: Colile

export const SIZE = 8;
export const CELLS = SIZE * SIZE;
export const EMPTY = 0;
export const PLAYER_1 = 1;
export const PLAYER_2 = 2;
export const MODE_POINTS = "points_full";
export const MODE_FOUR = "first_to_four";
export const DIRECTIONS = [[0, 1], [1, 0], [1, 1], [1, -1]];

/** The opponent of a player. Input: player (1 or 2). Output: 2 or 1. */
export const otherPlayer = (player) => 3 - player;

/** True when (row, column) lies on the board. */
export const inBounds = (row, col) => row >= 0 && row < SIZE && col >= 0 && col < SIZE;

/** A fresh position with player 1 to move. Output: {grid, toMove, moves}. */
export function newPosition() {
  return { grid: new Int8Array(CELLS), toMove: PLAYER_1, moves: [] };
}

/**
 * Place the current player's piece and return the new position.
 * Inputs: position; cell - index of an empty cell.
 * Raises: RangeError when the cell is off the board or taken.
 */
export function play(position, cell) {
  if (!Number.isInteger(cell) || cell < 0 || cell >= CELLS) {
    throw new RangeError(`Cell ${cell} is not on the board`);
  }
  if (position.grid[cell] !== EMPTY) throw new RangeError(`Cell ${cellName(cell)} is taken`);
  const grid = position.grid.slice();
  grid[cell] = position.toMove;
  return { grid, toMove: otherPlayer(position.toMove), moves: [...position.moves, cell] };
}

/** Rebuild a position from a list of moves. */
export function fromMoves(moves) {
  return moves.reduce(play, newPosition());
}

/** Indices of every empty cell. */
export function emptyCells(grid) {
  const cells = [];
  for (let cell = 0; cell < CELLS; cell++) if (grid[cell] === EMPTY) cells.push(cell);
  return cells;
}

/** Board coordinate as printed on the grid: 0 is "A1", 9 is "B2". */
export function cellName(cell) {
  return String.fromCharCode(65 + (cell % SIZE)) + (Math.floor(cell / SIZE) + 1);
}

/** Distance of a cell from the middle of the board; lower is more central. */
export function centreDistance(cell) {
  const middle = (SIZE - 1) / 2;
  return Math.abs(Math.floor(cell / SIZE) - middle) + Math.abs((cell % SIZE) - middle);
}
