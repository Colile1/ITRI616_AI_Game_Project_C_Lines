// File: ai.test.mjs
// Purpose: Test the rule-based opponents and every opponent offered on the site.
// Author: Colile

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { EMPTY, MODE_FOUR, fromMoves, newPosition } from "../../web/js/engine/board.js";
import { outcome } from "../../web/js/engine/rules.js";
import { greedyPoints, urgentCell } from "../../web/js/ai/greedy.js";
import { parseModel } from "../../web/js/ai/network.js";
import { chooseMove } from "../../web/js/ai/opponents.js";
import { bestOf, mostCentral, planPoints, rateMove, shortlist } from "../../web/js/ai/planner.js";
import { searchMove } from "../../web/js/ai/search.js";
import { play } from "../../web/js/engine/board.js";

const at = (path) => new URL(`../../web/${path}`, import.meta.url);
const config = JSON.parse(readFileSync(at("data/opponents.json"), "utf8"));
const loadModel = (id) => {
  const bytes = readFileSync(at(`models/${id}.bin`));
  return parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
};

test("winning comes before blocking", () => {
  assert.equal(urgentCell(fromMoves([0, 16, 1, 17, 2, 18])), 3);
  assert.equal(searchMove(fromMoves([0, 16, 1, 17, 2, 18])), 3);
});

test("a single threat is blocked", () => {
  const position = fromMoves([0, 40, 1, 50, 2]);
  assert.equal(urgentCell(position), 3);
  assert.equal(searchMove(position), 3);
});

test("search turns two connected pieces into an open three", () => {
  let position = fromMoves([27, 0, 28, 7]);
  for (let n = 0; n < 5 && !outcome(position, MODE_FOUR).over; n++) position = play(position, searchMove(position));
  assert.equal(outcome(position, MODE_FOUR).winner, 1);
});

test("search repeats itself exactly", () => {
  const position = fromMoves([27, 36, 28]);
  assert.equal(searchMove(position), searchMove(position));
});

test("greedy takes the cell worth most", () => {
  assert.equal(greedyPoints(fromMoves([0, 56, 1, 63, 3, 40]), () => 0), 2);
});

test("a file that is not a model is refused", () => {
  assert.throws(() => parseModel(new ArrayBuffer(16)), /not a C_lines model/);
});

test("every opponent on the site plays a legal move", () => {
  const ids = config.opponents.map((o) => o.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const opponent of config.opponents) {
    const model = opponent.model ? loadModel(opponent.model) : null;
    for (const position of [newPosition(), fromMoves([27, 28, 35, 36, 0])]) {
      assert.equal(position.grid[chooseMove(position, opponent, model, () => 0.99)], EMPTY, opponent.id);
    }
  }
});

test("every mode's analyst network is published", () => {
  for (const { analyst } of Object.values(config.modes)) assert.ok(existsSync(at(`models/${analyst}.bin`)), analyst);
});

test("the planner takes a five over a four", () => {
  // Player 1 holds A1-B1-D1-E1 (C1 makes five) and A3-B3-C3 (D3 makes four).
  const position = fromMoves([0, 63, 1, 45, 3, 56, 4, 42, 16, 37, 17, 60, 18, 47]);
  assert.equal(planPoints(position, { depth: 4, width: 8 }, () => 0), 2);
});

test("dropping hopeless moves early does not change which moves are best", () => {
  const options = { depth: 4, width: 6 };
  for (const moves of [[], [27, 28, 35, 36, 0], [0, 63, 1, 45, 3, 56, 4, 42, 16, 37, 17, 60, 18, 47]]) {
    const position = fromMoves(moves);
    const list = shortlist(position.grid, position.toMove, 12);
    const exact = list.map(({ cell }) => rateMove(position, cell, options));
    const wanted = list.filter((_, n) => exact[n] === Math.max(...exact)).map(({ cell }) => cell);
    assert.deepEqual(bestOf(position, list, options).map(({ cell }) => cell), wanted);
  }
});

test("the planner settles a tie by the centre, not by points now", () => {
  const corner = { cell: 0, worth: 9 }, middle = { cell: 27, worth: 0 };
  assert.deepEqual(mostCentral([corner, middle]), [middle]);
  assert.ok([27, 28, 35, 36].includes(planPoints(newPosition(), { depth: 4, width: 8 }, () => 0)));
});
