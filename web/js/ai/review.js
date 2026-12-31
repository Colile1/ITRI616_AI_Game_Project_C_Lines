// File: review.js
// Purpose: Look back over a finished game and find the visitor's costliest
//          moves, with a better one for each.
// Author: Colile

import { MODE_FOUR, PLAYER_1, PLAYER_2, cellName, fromMoves, otherPlayer, play } from "../engine/board.js";
import { winningCells } from "../engine/lines.js";
import { outcome } from "../engine/rules.js";
import { rateMove, bestMove } from "./planner.js";
import { SearchBoard, searchMove } from "./search.js";
import { canWin, winningMoves } from "./solver.js";

const MOST_SHOWN = 3;
const WIN_DEPTH = 3;        // own moves looked ahead for a forced win
const SAFE_TRIES = 12;      // cells tried when looking for a safe move
const WORTH_MENTIONING = 0.75; // points; smaller differences are noise
const PLAN = { depth: 4, width: 8 };

/** First-to-four: what went wrong with one move. Output: {better, cost, text} or null. */
function reviewFour(position, played) {
  const { grid, toMove } = position;
  const wins = winningCells(grid, toMove);
  if (wins.length) {
    return wins.includes(played) ? null
      : { better: wins[0], cost: 3, text: `${cellName(wins[0])} would have won at once.` };
  }
  const dangers = winningCells(grid, otherPlayer(toMove));
  if (dangers.length > 1) return null; // already lost, whatever was played
  if (dangers.length && dangers[0] !== played) {
    return { better: dangers[0], cost: 3, text: `${cellName(dangers[0])} had to be blocked.` };
  }
  const forced = winningMoves(position, WIN_DEPTH);
  if (forced.length) {
    return forced.includes(played) ? null
      : { better: forced[0], cost: 2, text: `${cellName(forced[0])} would have forced a win.` };
  }
  if (dangers.length || !canWin(play(position, played), WIN_DEPTH)) return null;
  const safe = new SearchBoard(grid).shortlist(SAFE_TRIES).find((cell) => !canWin(play(position, cell), WIN_DEPTH));
  return safe === undefined ? null
    : { better: safe, cost: 2, text: `This let the other side force a win. ${cellName(safe)} would have held on.` };
}

/**
 * For a loss with no single mistake to point at: the last move, before the game
 * was beyond saving, where the search opponent would have chosen differently.
 * Output: array with at most one finding.
 */
function slippedAway(moves, human) {
  const own = moves.map((_, index) => index).filter((index) => (index % 2 === 0 ? PLAYER_1 : PLAYER_2) === human);
  const before = (index) => fromMoves(moves.slice(0, index));
  const lostAt = own.find((index) => canWin(before(index + 1), WIN_DEPTH));
  if (lostAt === undefined) return [];
  for (const index of own.filter((n) => n <= lostAt).reverse()) {
    const better = searchMove(before(index));
    if (better === moves[index]) continue;
    return [{ index, played: moves[index], better, text: `By move ${lostAt + 1} the game could not be saved. The Searcher would have played ${cellName(better)} here.` }];
  }
  return [];
}

/** Points game: how many points a move gave up over the next few moves. */
function reviewPoints(position, played) {
  const best = bestMove(position, PLAN);
  const cost = best.value - rateMove(position, played, PLAN);
  if (cost < WORTH_MENTIONING) return null;
  return { better: best.cell, cost, text: `${cellName(best.cell)} was worth about ${Math.round(cost * 2) / 2} more over the next few moves.` };
}

/**
 * Find the moves that cost a player most.
 * Inputs: moves - the whole game; mode; human - the player to review.
 * Output: up to three {index, played, better, text}, in the order played.
 */
export function reviewGame(moves, mode, human) {
  const judge = mode === MODE_FOUR ? reviewFour : reviewPoints;
  const found = [];
  moves.forEach((played, index) => {
    if ((index % 2 === 0 ? PLAYER_1 : PLAYER_2) !== human) return;
    const verdict = judge(fromMoves(moves.slice(0, index)), played);
    if (verdict) found.push({ index, played, ...verdict });
  });
  const foe = otherPlayer(human);
  if (!found.length && mode === MODE_FOUR && outcome(fromMoves(moves), mode).winner === foe) return slippedAway(moves, human);
  return found.sort((a, b) => b.cost - a.cost || b.index - a.index).slice(0, MOST_SHOWN)
    .sort((a, b) => a.index - b.index)
    .map(({ index, played, better, text }) => ({ index, played, better, text }));
}
