// File: guided.mjs
// Purpose: Plan 004. Ways to let the network guide the Planner's search, and
//          the same search without the network to compare them with.
// Author: Colile

import { CELLS, centreDistance } from "../web/js/engine/board.js";
import { allBest, pickOne } from "../web/js/ai/greedy.js";
import { rankMoves } from "../web/js/ai/opponents.js";
import { bestOf, planPoints, settleTie, shortlist } from "../web/js/ai/planner.js";

const SEARCH = { depth: 6, width: 6 }; // the Planner's own
const SUGGESTIONS = 6;

/** Check some cells with the search and take the best; settle picks between equals. */
function checkCells(position, cells, random, settle = settleTie) {
  const moves = shortlist(position.grid, position.toMove, CELLS).filter((move) => cells.includes(move.cell));
  return pickOne(settle(bestOf(position, moves, SEARCH)), random).cell;
}

const byRule = ({ grid, toMove }, count) => shortlist(grid, toMove, count).map((move) => move.cell);
const byNetwork = (position, model) => rankMoves(position, model).map((move) => move.cell);

/** Each player: (position, model, random) => cell. */
export const PLAYERS = {
  planner: (position, model, random) => planPoints(position, SEARCH, random),
  planner8: (position, model, random) => planPoints(position, { depth: 6, width: 8 }, random),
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
  centre: (position, model, random) => checkCells(position, byRule(position, SEARCH.width), random,
    (moves) => allBest(moves, (move) => -centreDistance(move.cell))),
  chance: (position, model, random) => checkCells(position, byRule(position, SEARCH.width), random, (moves) => moves),
};
