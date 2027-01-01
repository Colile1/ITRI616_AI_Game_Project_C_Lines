// File: guided.mjs
// Purpose: Plan 004. Ways to let the network guide the Planner's search, and
//          the same search without the network to compare them with.
// Author: Colile

import { CELLS } from "../web/js/engine/board.js";
import { allBest, pickOne } from "../web/js/ai/greedy.js";
import { rankMoves } from "../web/js/ai/opponents.js";
import { bestOf, mostCentral, planPoints, shortlist } from "../web/js/ai/planner.js";

const SEARCH = { depth: 6, width: 6 }; // the Planner's own
const SUGGESTIONS = 6;

/** How the Planner settled ties when plan 004 began: worth most now, then most central. */
const settleTie = (moves) => mostCentral(allBest(moves, (move) => move.worth));

/** Check some cells with the search and take the best; settle picks between equals. */
function checkCells(position, cells, random, settle = settleTie, search = SEARCH) {
  const moves = shortlist(position.grid, position.toMove, CELLS).filter((move) => cells.includes(move.cell));
  return pickOne(settle(bestOf(position, moves, search)), random).cell;
}

const byRule = ({ grid, toMove }, count) => shortlist(grid, toMove, count).map((move) => move.cell);
const byNetwork = (position, model) => rankMoves(position, model).map((move) => move.cell);

/** Each player: (position, model, random) => cell. */
export const PLAYERS = {
  planner: (position, model, random) => checkCells(position, byRule(position, SEARCH.width), random),
  planner8: (position, model, random) =>
    checkCells(position, byRule(position, 8), random, settleTie, { ...SEARCH, width: 8 }),
  wide: (position, model, random) => checkCells(position, byRule(position, 2 * SUGGESTIONS), random),
  swap: (position, model, random) => checkCells(position, byNetwork(position, model).slice(0, SUGGESTIONS), random),
  add: (position, model, random) =>
    checkCells(position, [...byRule(position, SUGGESTIONS), ...byNetwork(position, model).slice(0, SUGGESTIONS)], random),
  tie: (position, model, random) => {
    const order = byNetwork(position, model);
    const settle = (moves) => allBest(moves, (move) => -order.indexOf(move.cell));
    return checkCells(position, byRule(position, SEARCH.width), random, settle);
  },
  // Other ways to settle a tie, without the network.
  centre: (position, model, random) => planPoints(position, SEARCH, random), // today's Planner
  chance: (position, model, random) => checkCells(position, byRule(position, SEARCH.width), random, (moves) => moves),
};
