// File: make_puzzles.mjs
// Purpose: Write web/data/puzzles.json: first-to-four positions with exactly one
//          first move that forces a win in the stated number of moves.
//          Usage: node scripts/make_puzzles.mjs [--count 366] [--seed 1]
// Author: Colile

import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { emptyCells, fromMoves, otherPlayer, play } from "../web/js/engine/board.js";
import { winningCells } from "../web/js/engine/lines.js";
import { SearchBoard } from "../web/js/ai/search.js";
import { canWin, winningMoves } from "../web/js/ai/solver.js";
import { packMoves } from "../web/js/ui/share.js";

const OUT = new URL("../web/data/puzzles.json", import.meta.url);
const PATTERN = [2, 2, 3];   // moves to win on each day, repeating
const MIN_PIECES = 7, MAX_PIECES = 22;
const GOOD_CELLS = 10;       // players choose among this many sensible cells

/** Repeatable random numbers in [0, 1), so the same seed gives the same file. */
function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A sensible but imperfect move: block a loss, else one of the better cells. */
function casualMove({ grid, toMove }, random) {
  const block = winningCells(grid, otherPlayer(toMove))[0];
  if (block !== undefined) return block;
  const cells = new SearchBoard(grid).shortlist(GOOD_CELLS);
  return cells[Math.floor(random() * cells.length)];
}

/** Moves to win when the position makes a fair puzzle, else 0. */
export function puzzleLength(position) {
  const { grid, toMove } = position;
  if (winningCells(grid, toMove).length || winningCells(grid, otherPlayer(toMove)).length) return 0;
  for (const n of [2, 3]) {
    if (canWin(position, n)) return winningMoves(position, n).length === 1 ? n : 0;
  }
  return 0;
}

/** Play casual games and collect puzzles until every length has enough. */
function collect(count, random) {
  const wanted = new Map();
  for (let day = 0; day < count; day++) wanted.set(PATTERN[day % PATTERN.length], (wanted.get(PATTERN[day % PATTERN.length]) ?? 0) + 1);
  const found = new Map([...wanted.keys()].map((n) => [n, []]));
  while ([...wanted].some(([n, need]) => found.get(n).length < need)) {
    let position = fromMoves([]);
    while (position.moves.length < MAX_PIECES && emptyCells(position.grid).length) {
      const n = position.moves.length >= MIN_PIECES ? puzzleLength(position) : 0;
      if (n && found.get(n).length < wanted.get(n)) {
        found.get(n).push(packMoves(position.moves));
        break; // one puzzle per game, so no two look alike
      }
      if (winningCells(position.grid, position.toMove).length) break;
      position = play(position, casualMove(position, random));
    }
  }
  return found;
}

function main() {
  const { values } = parseArgs({ options: { count: { type: "string", default: "366" }, seed: { type: "string", default: "1" } } });
  const count = Number(values.count);
  if (!Number.isInteger(count) || count < 1) throw new Error("--count must be a whole number above 0");
  const found = collect(count, seeded(Number(values.seed)));
  const puzzles = Array.from({ length: count }, (_, day) => {
    const n = PATTERN[day % PATTERN.length];
    return { n, moves: found.get(n).pop() };
  });
  writeFileSync(OUT, `[\n${puzzles.map((puzzle) => ` ${JSON.stringify(puzzle)}`).join(",\n")}\n]\n`);
  console.log(`Puzzles: ${count}`);
}

main();
