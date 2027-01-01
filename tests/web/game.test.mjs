// File: game.test.mjs
// Purpose: Test game flow, shared links, saved results and board keys without a browser.
// Author: Colile

import assert from "node:assert/strict";
import { test } from "node:test";
import { MODE_FOUR, MODE_POINTS, PLAYER_1, PLAYER_2, cellName, fromMoves, newPosition, play } from "../../web/js/engine/board.js";
import { pointsGained, score, scoringCells, threats } from "../../web/js/engine/lines.js";
import { Game } from "../../web/js/ui/game.js";
import { nextFocus, relativeValues } from "../../web/js/ui/board-view.js";
import { nextToBeat } from "../../web/js/ui/ladder.js";
import { cellsLeftText, moveListText, opinion, statusText } from "../../web/js/ui/panel.js";
import { decodeGame, encodeGame } from "../../web/js/ui/share.js";
import { addResult, loadAside, loadGame, loadRecord, loadSetup, saveAside, saveGame } from "../../web/js/ui/storage.js";

const FOUR_IN_ROW = [0, 8, 1, 9, 2, 10, 3]; // player 1 fills A1 to D1
const memoryStore = (data = {}) => ({ getItem: (key) => data[key] ?? null, setItem: (key, value) => { data[key] = value; } });

test("illegal moves are refused with a reason", () => {
  assert.throws(() => play(newPosition(), 64), /not on the board/);
  assert.throws(() => fromMoves([0, 0]), /A1 is taken/);
});

test("playing does not change the earlier position", () => {
  const start = newPosition();
  play(start, 5);
  assert.equal(start.grid[5], 0);
});

test("points gained equals the change in score", () => {
  const { grid } = fromMoves([0, 20, 1, 21, 3, 40]);
  const after = grid.slice();
  after[2] = PLAYER_1;
  assert.equal(pointsGained(grid, 2, PLAYER_1), score(after, PLAYER_1) - score(grid, PLAYER_1));
});

test("threats separate wins from blocks", () => {
  const { grid, toMove } = fromMoves([0, 16, 1, 17, 2, 18]);
  assert.deepEqual(threats(grid, toMove), { win: [3], block: [19] });
});

test("four in a row ends first-to-four but not the points game", () => {
  const four = new Game({ mode: MODE_FOUR, opponentId: "x", moves: FOUR_IN_ROW });
  assert.equal(four.humanResult, "won");
  assert.deepEqual(four.winningLine, [0, 1, 2, 3]);
  assert.throws(() => four.place(40), /over/);
  assert.equal(new Game({ mode: MODE_POINTS, moves: FOUR_IN_ROW }).result.over, false);
});

test("undo returns the turn to the visitor", () => {
  const cases = [[PLAYER_1, [], 0], [PLAYER_1, [0, 1], 2], [PLAYER_1, [0, 1, 2], 1], [PLAYER_2, [0], 0], [PLAYER_2, [0, 1, 2], 2]];
  for (const [human, moves, size] of cases) {
    const game = new Game({ mode: MODE_POINTS, opponentId: "x", human, moves });
    assert.equal(game.undoSize, size, `player ${human} after ${moves.length} moves`);
    game.undo();
    if (size) assert.equal(game.position.toMove, human);
  }
  assert.equal(new Game({ mode: MODE_POINTS, moves: [0, 1] }).undoSize, 1);
});

test("a shared link restores the same game", () => {
  const game = { mode: MODE_FOUR, opponentId: "four-1", human: PLAYER_2, moves: [0, 63, 27, 36] };
  assert.deepEqual(decodeGame(`#${encodeGame(game)}`), game);
});

test("damaged links are rejected", () => {
  const afterTheEnd = encodeGame({ mode: MODE_FOUR, opponentId: "x", human: 1, moves: [...FOUR_IN_ROW, 40] });
  for (const link of ["", "#g=", "#g=p.1.x.AA", "#g=z.1.x.AB", "#g=p.3.x.AB", "#g=p.1.x.A!", afterTheEnd]) {
    assert.equal(decodeGame(link), null, link);
  }
});

test("results add up and survive damaged storage", () => {
  const store = memoryStore({ "c-lines.record": "{broken" });
  assert.deepEqual(loadSetup(store), {});
  addResult(store, "a", "won");
  addResult(store, "a", "lost");
  assert.deepEqual(loadRecord(store), { a: { won: 1, lost: 1, drew: 0 } });
});

test("arrow keys stay on the board", () => {
  assert.equal(nextFocus(0, "ArrowLeft"), 0);
  assert.equal(nextFocus(7, "ArrowRight"), 7);
  assert.equal(nextFocus(60, "ArrowDown"), 60);
  assert.equal(nextFocus(10, "ArrowDown"), 18);
  assert.equal(nextFocus(10, "Home"), 8);
  assert.equal(nextFocus(10, "End"), 15);
  assert.equal(nextFocus(10, "x"), null);
});

test("status, move list and opinion read correctly", () => {
  const names = ["", "You", "Rival"];
  const live = new Game({ mode: MODE_FOUR, opponentId: "x" });
  assert.equal(statusText(live, names, false), "Your turn. Choose an empty cell.");
  assert.equal(statusText(new Game({ mode: MODE_FOUR, opponentId: "x", moves: FOUR_IN_ROW }), names, false), "You won.");
  assert.equal(moveListText([0, 9, 63]), "1. A1  B2\n2. H8");
  assert.match(opinion([2, null], PLAYER_1, names).text, /You are far ahead/);
  assert.match(opinion([2, null], PLAYER_2, names).text, /Rival is far ahead/);
  assert.match(opinion([0, null], PLAYER_1, names).text, /about even/);
  assert.equal(cellName(63), "H8");
});

test("a points game says how much is left and how it ended", () => {
  const names = ["", "You", "Rival"];
  const all = Array.from({ length: 64 }, (_, cell) => cell);
  const game = new Game({ mode: MODE_POINTS, opponentId: "x", moves: all.slice(0, 63) });
  assert.match(cellsLeftText(game), /^1 cell left\./);
  assert.match(cellsLeftText(new Game({ mode: MODE_POINTS })), /^64 cells left\./);
  assert.equal(cellsLeftText(new Game({ mode: MODE_FOUR })), "");
  game.place(63);
  assert.equal(cellsLeftText(game), "");
  const [high, low] = game.scores.toSorted((a, b) => b - a);
  assert.ok(statusText(game, names, false).endsWith(`, ${high} to ${low}.`), statusText(game, names, false));
});

test("the next opponent is a harder one that is not beaten yet", () => {
  const opponents = [{ id: "a", mode: "m" }, { id: "z", mode: "other" }, { id: "b", mode: "m" }, { id: "c", mode: "m" }];
  const won = { won: 1 };
  assert.equal(nextToBeat(opponents, "m", {}).id, "a");
  assert.equal(nextToBeat(opponents, "m", { b: won, a: { won: 0, lost: 3 } }, "a").id, "c");
  assert.equal(nextToBeat(opponents, "m", { c: won }, "b"), undefined);
  assert.equal(nextToBeat(opponents, "m", {}, "c"), undefined, "easier ones are not suggested after a win");
});

test("network ratings run from 0 to 100 and skip taken cells", () => {
  assert.deepEqual(relativeValues([0.01, null, 0.03, 0.02]), [0, null, 100, 50]);
  assert.deepEqual(relativeValues([0.5, null]), [100, null]);
});

test("the last move of each side shows what it scored", () => {
  // Both fill a row of three: A1 B1 C1 and A3 B3 C3.
  const game = new Game({ mode: MODE_POINTS, opponentId: "x", moves: [0, 16, 1, 17, 2, 18] });
  assert.deepEqual(game.gains, [
    { cell: 2, player: PLAYER_1, points: 0.25, cells: [0, 1, 2] },
    { cell: 18, player: PLAYER_2, points: 0.25, cells: [16, 17, 18] },
  ]);
  assert.equal(statusText(game, ["", "You", "Rival"], false), "Rival scored 0.25. Your turn.");
  game.place(63);
  assert.equal(game.gains.length, 1, "a move that scores nothing is left out");
  assert.equal(statusText(game, ["", "You", "Rival"], true), "Rival is thinking");
  assert.deepEqual(new Game({ mode: MODE_FOUR, moves: [0, 16, 1, 17, 2] }).gains, []);
});

test("a piece in two lines lights both, and gains add up to the score", () => {
  const moves = [0, 63, 1, 61, 10, 59, 18, 47, 2];
  const { grid } = fromMoves(moves);
  assert.deepEqual(scoringCells(grid, 2).sort((a, b) => a - b), [0, 1, 2, 10, 18]);
  let total = 0;
  moves.forEach((_, n) => {
    const game = new Game({ mode: MODE_POINTS, moves: moves.slice(0, n + 1) });
    total += game.gains.find(({ cell }) => cell === moves[n])?.points ?? 0;
  });
  assert.equal(total, score(grid, PLAYER_1) + score(grid, PLAYER_2));
});

test("a game counts as started once the visitor has moved", () => {
  const started = (details) => new Game({ mode: MODE_POINTS, ...details }).started;
  assert.equal(started({ opponentId: "x", moves: [] }), false);
  assert.equal(started({ opponentId: "x", moves: [0] }), true);
  assert.equal(started({ opponentId: "x", human: PLAYER_2, moves: [0] }), false, "only the computer has moved");
  assert.equal(started({ opponentId: "x", human: PLAYER_2, moves: [0, 1] }), true);
  assert.equal(started({ opponentId: "friend", human: PLAYER_2, moves: [0] }), true);
  assert.equal(started({ moves: [0] }), true);
});

test("a friend's reply continues a game, and anything else replaces it", () => {
  const game = (details) => new Game({ mode: MODE_POINTS, opponentId: "friend", human: PLAYER_1, ...details });
  const mine = game({ moves: [0] });
  assert.equal(game({ moves: [0, 9] }).continues(mine), true);
  assert.equal(game({ moves: [5, 9] }).continues(mine), false);
  assert.equal(game({ moves: [] }).continues(mine), false);
  assert.equal(game({ moves: [0, 9], opponentId: "x" }).continues(mine), false);
});

test("a game that was put aside is kept apart from the present one", () => {
  const store = memoryStore();
  assert.equal(loadAside(store), "");
  saveGame(store, "new");
  saveAside(store, "old");
  assert.deepEqual([loadGame(store), loadAside(store)], ["new", "old"]);
});
