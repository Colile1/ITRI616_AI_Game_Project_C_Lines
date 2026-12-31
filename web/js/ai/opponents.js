// File: opponents.js
// Purpose: Turn an entry of data/opponents.json into a move.
// Author: Colile

import { CELLS, EMPTY, emptyCells } from "../engine/board.js";
import { encode } from "./encoding.js";
import { greedyPoints, lineBuilder, pickOne, richestCells, urgentCell } from "./greedy.js";
import { forward } from "./network.js";
import { planPoints } from "./planner.js";
import { searchMove } from "./search.js";

const OPENING_PLIES = 4;   // the AI varies its moves this early on
const OPENING_CHOICES = 3; // among this many of its favourites

/** Value of every empty cell, best first. Output: array of {cell, value}. */
export function rankMoves(position, model) {
  const values = forward(model, encode(position));
  return emptyCells(position.grid)
    .map((cell) => ({ cell, value: values[cell] }))
    .sort((a, b) => b.value - a.value);
}

/**
 * Cells a rule allows the network to choose from, or null for all of them.
 * "four": win now, else block now. "points": only the cells worth most right now.
 */
function assistedCells(position, assist) {
  if (assist === "points") return richestCells(position);
  const urgent = assist === "four" ? urgentCell(position) : null;
  return urgent === null ? null : [urgent];
}

/**
 * Network move. Early moves vary, so a player cannot win twice by memory; an
 * opponent marked sure (used for hints) always plays its favourite.
 */
function networkMove(position, model, { assist, sure }, random) {
  const allowed = assistedCells(position, assist);
  if (allowed?.length === 1) return allowed[0];
  const ranked = rankMoves(position, model).filter(({ cell }) => !allowed || allowed.includes(cell));
  const choices = !sure && position.moves.length < OPENING_PLIES ? OPENING_CHOICES : 1;
  return pickOne(ranked.slice(0, choices), random).cell;
}

/**
 * Choose a move for an opponent.
 * Inputs: position; opponent - an opponents.json entry; model - parsed network
 * or null; random - function returning [0, 1).
 * Output: index of an empty cell.
 */
export function chooseMove(position, opponent, model, random = Math.random) {
  if (!position.grid.includes(EMPTY)) throw new Error("The board is full");
  switch (opponent.kind) {
    case "network": return networkMove(position, model, opponent, random);
    case "greedy": return greedyPoints(position, random);
    case "lines": return lineBuilder(position, random);
    case "planner": return planPoints(position, opponent.search, random);
    case "search": return searchMove(position, opponent.search);
    case "random": return pickOne(emptyCells(position.grid), random);
    default: throw new Error(`Unknown opponent kind: ${opponent.kind}`);
  }
}

/** Values per cell for the overlay. Output: array of CELLS numbers, null where taken. */
export function moveValues(position, model) {
  const out = new Array(CELLS).fill(null);
  rankMoves(position, model).forEach(({ cell, value }) => { out[cell] = value; });
  return out;
}
