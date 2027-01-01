// File: puzzle.test.mjs
// Purpose: Prove every published puzzle, and check dates, streaks and replies.
// Author: Colile

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { emptyCells, fromMoves, otherPlayer, play } from "../../web/js/engine/board.js";
import { winningCells } from "../../web/js/engine/lines.js";
import { canWin, winningMoves } from "../../web/js/ai/solver.js";
import { Puzzle, numberFromLink, puzzleDate, shareText, streak, todaysNumber } from "../../web/js/ui/puzzle.js";
import { unpackMoves } from "../../web/js/ui/share.js";
import { loadPuzzles, savePuzzle } from "../../web/js/ui/storage.js";

const puzzles = JSON.parse(readFileSync(new URL("../../web/data/puzzles.json", import.meta.url), "utf8"));

test("every puzzle has exactly one winning first move, and none is too easy", () => {
  assert.ok(puzzles.length >= 366);
  assert.equal(new Set(puzzles.map((p) => p.moves)).size, puzzles.length);
  puzzles.forEach(({ n, moves }, day) => {
    const position = fromMoves(unpackMoves(moves));
    const { grid, toMove } = position;
    assert.equal(winningCells(grid, toMove).length + winningCells(grid, otherPlayer(toMove)).length, 0, `day ${day}`);
    assert.equal(canWin(position, n - 1), false, `day ${day} can be won faster`);
    assert.equal(winningMoves(position, n).length, 1, `day ${day}`);
  });
});

test("the answer always leads to a solved puzzle in time", () => {
  for (const data of puzzles) {
    const puzzle = new Puzzle(data);
    let moves = 0;
    while (!puzzle.solved) {
      assert.equal(puzzle.attempt(puzzle.answer), true);
      moves += 1;
      assert.ok(moves <= data.n, data.moves);
    }
  }
});

test("a two-move puzzle can be checked by hand: every reply still loses", () => {
  for (const data of puzzles.filter((p) => p.n === 2).slice(0, 40)) {
    const puzzle = new Puzzle(data);
    const next = play(puzzle.position, puzzle.answer);
    assert.equal(winningCells(next.grid, next.toMove).length, 0);
    for (const reply of emptyCells(next.grid)) assert.ok(winningCells(play(next, reply).grid, puzzle.solver).length);
  }
});

test("a wrong move changes nothing", () => {
  const puzzle = new Puzzle(puzzles[0]);
  const before = puzzle.position;
  const wrong = emptyCells(before.grid).find((cell) => cell !== puzzle.answer);
  assert.equal(puzzle.attempt(wrong), false);
  assert.equal(puzzle.position, before);
});

test("the puzzle changes at midnight on the visitor's calendar", () => {
  assert.equal(todaysNumber(new Date(2026, 11, 31, 0, 1)), 1);
  assert.equal(todaysNumber(new Date(2026, 11, 31, 23, 59)), 1);
  assert.equal(todaysNumber(new Date(2027, 0, 1, 0, 1)), 2);
  assert.equal(todaysNumber(new Date(2020, 0, 1)), 1, "a wrong clock still gets a puzzle");
  assert.equal(puzzleDate(2), "1 January 2027");
  assert.equal(puzzleDate(1, true), "31 Dec");
});

test("links open published puzzles only", () => {
  assert.equal(numberFromLink("#3", 10), 3);
  for (const hash of ["", "#11", "#0", "#abc", "#-1"]) assert.equal(numberFromLink(hash, 10), 10, hash);
});

test("streaks count days solved on time without help", () => {
  const good = { tries: 1, helped: false, onTime: true };
  assert.equal(streak({}, 5), 0);
  assert.equal(streak({ 3: good, 4: good }, 5), 2, "today is still open");
  assert.equal(streak({ 3: good, 4: good, 5: good }, 5), 3);
  assert.equal(streak({ 3: good, 5: good }, 5), 1);
  assert.equal(streak({ 4: { ...good, helped: true }, 5: good }, 5), 1);
  assert.equal(streak({ 4: { ...good, onTime: false }, 5: good }, 5), 1);
});

test("the first result is kept, and sharing does not give the answer away", () => {
  const data = {};
  const store = { getItem: (key) => data[key] ?? null, setItem: (key, value) => { data[key] = value; } };
  savePuzzle(store, 4, { tries: 3, helped: false, onTime: true });
  savePuzzle(store, 4, { tries: 1, helped: false, onTime: true });
  assert.equal(loadPuzzles(store)[4].tries, 3);
  assert.equal(shareText(4, loadPuzzles(store)[4], "L"), "C_lines puzzle 4: solved in 3 tries. Can you?\nL");
});
