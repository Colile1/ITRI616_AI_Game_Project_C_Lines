// File: review.test.mjs
// Purpose: Check the forced-win solver against brute force, and the game review.
// Author: Colile

import assert from "node:assert/strict";
import { test } from "node:test";
import { MODE_FOUR, MODE_POINTS, PLAYER_1, PLAYER_2, emptyCells, fromMoves, otherPlayer, play } from "../../web/js/engine/board.js";
import { winningCells } from "../../web/js/engine/lines.js";
import { planPoints } from "../../web/js/ai/planner.js";
import { reviewGame } from "../../web/js/ai/review.js";
import { canWin, winningMoves } from "../../web/js/ai/solver.js";

/** Repeatable random numbers. */
function seeded(seed) {
  return () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
}

/** The slow, obvious definition of "can force a win in n moves". */
function bruteForce(position, n) {
  if (winningCells(position.grid, position.toMove).length) return true;
  if (n === 1) return false;
  return emptyCells(position.grid).some((cell) => {
    const next = play(position, cell);
    if (winningCells(next.grid, next.toMove).length) return false;
    return emptyCells(next.grid).every((reply) => bruteForce(play(next, reply), n - 1));
  });
}

/** Random games, stopped before anyone has four in a row. */
function* randomPositions(count, seed, length) {
  const random = seeded(seed);
  while (count > 0) {
    let position = fromMoves([]);
    while (position.moves.length < length) {
      const cells = emptyCells(position.grid).filter((cell) => cell % 8 < 5 && cell < 40);
      const cell = cells[Math.floor(random() * cells.length)];
      if (winningCells(position.grid, position.toMove).includes(cell)) break;
      position = play(position, cell);
    }
    if (position.moves.length < length) continue;
    count -= 1;
    yield position;
  }
}

test("the solver agrees with brute force on wins in two", () => {
  let wins = 0;
  for (const position of randomPositions(120, 7, 9)) {
    const expected = bruteForce(position, 2);
    wins += expected;
    assert.equal(canWin(position, 2), expected, position.moves.join(" "));
    assert.equal(winningMoves(position, 2).length > 0, expected);
  }
  assert.ok(wins > 10 && wins < 110, `needs both kinds of position, got ${wins}`);
});

test("a forced win in three beats every defence", () => {
  let tried = 0;
  for (const position of randomPositions(60, 21, 8)) {
    if (canWin(position, 2)) continue;
    const [first] = winningMoves(position, 3);
    if (first === undefined) continue;
    tried += 1;
    const next = play(position, first);
    assert.equal(winningCells(next.grid, next.toMove).length, 0);
    for (const reply of emptyCells(next.grid)) assert.ok(canWin(play(next, reply), 2), `${position.moves} ${first} ${reply}`);
  }
  assert.ok(tried > 3, `only ${tried} positions had one`);
});

test("review finds a missed win and a missed block", () => {
  const missedWin = [0, 40, 1, 50, 2, 60, 30, 58];
  assert.deepEqual(reviewGame(missedWin, MODE_FOUR, PLAYER_1).at(-1), { index: 6, played: 30, better: 3, text: "D1 would have won at once." });
  const missedBlock = [0, 40, 1, 50, 2, 60, 3];
  const [last] = reviewGame(missedBlock, MODE_FOUR, PLAYER_2).slice(-1);
  assert.equal(last.index, 5);
  assert.equal(last.better, 3);
  assert.match(last.text, /had to be blocked/);
});

test("review names the move that let the other side force a win", () => {
  const moves = [28, 43, 12, 37, 45, 32, 42, 10, 26, 4, 44];
  const found = reviewGame(moves, MODE_FOUR, PLAYER_2).find(({ index }) => index === 3);
  assert.match(found.text, /let the other side force a win/);
  assert.equal(canWin(fromMoves(moves.slice(0, 4)), 3), true);
  assert.equal(canWin(play(fromMoves(moves.slice(0, 3)), found.better), 3), false);
});

test("a loss without one clear mistake still gets a useful pointer", () => {
  const moves = [27, 0, 28, 7, 29, 26, 30];
  const found = reviewGame(moves, MODE_FOUR, PLAYER_2);
  assert.equal(found.length, 1);
  assert.match(found[0].text, /By move 4 the game could not be saved/);
  assert.notEqual(found[0].better, moves[found[0].index]);
  assert.deepEqual(reviewGame(moves, MODE_FOUR, PLAYER_1), [], "the winner is not told off");
});

test("in the points game, a planned game is not criticised and a careless one is", () => {
  const random = seeded(5);
  let position = fromMoves([]);
  while (position.moves.length < 64) {
    const careless = position.toMove === PLAYER_2;
    const cells = emptyCells(position.grid);
    position = play(position, careless ? cells[Math.floor(random() * cells.length)] : planPoints(position, { depth: 4, width: 8 }, random));
  }
  assert.deepEqual(reviewGame(position.moves, MODE_POINTS, PLAYER_1), []);
  const found = reviewGame(position.moves, MODE_POINTS, otherPlayer(PLAYER_1));
  assert.equal(found.length, 3);
  found.forEach(({ index, played }) => { assert.equal(index % 2, 1); assert.equal(position.moves[index], played); });
});

test("a review of both sides takes under six seconds", () => {
  let position = fromMoves([]);
  while (position.moves.length < 40) {
    const cells = emptyCells(position.grid);
    // Weak moves that never finish a line make a long game with a full review.
    const quiet = cells.filter((cell) => !winningCells(position.grid, position.toMove).includes(cell));
    const block = winningCells(position.grid, otherPlayer(position.toMove))[0];
    position = play(position, block ?? quiet[(position.moves.length * 29) % quiet.length]);
  }
  const start = performance.now();
  reviewGame(position.moves, MODE_FOUR, PLAYER_1);
  reviewGame(position.moves, MODE_FOUR, PLAYER_2);
  const took = performance.now() - start;
  assert.ok(took < 6000, `${Math.round(took)} ms`);
});
