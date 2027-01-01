// File: golden.test.mjs
// Purpose: Prove the browser engine and network agree with the Python project on
//          positions exported by scripts/export_web.py.
// Author: Colile

import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { CELLS, MODE_FOUR, MODE_POINTS, PLAYER_1, PLAYER_2, fromMoves } from "../../web/js/engine/board.js";
import { score } from "../../web/js/engine/lines.js";
import { outcome } from "../../web/js/engine/rules.js";
import { encode } from "../../web/js/ai/encoding.js";
import { forward, inputPlanes, parseModel } from "../../web/js/ai/network.js";

const file = (path) => readFileSync(new URL(path, import.meta.url));
const PROGRESS_PLANE = 5;

/** One set of positions per number of input layers, each with the network that reads them. */
const sets = readdirSync(new URL("fixtures/", import.meta.url)).filter((name) => name.startsWith("golden-")).map((name) => {
  const { model: modelId, planes: count, cases } = JSON.parse(file(`fixtures/${name}`));
  const bytes = file(`../../web/models/${modelId}.bin`);
  const model = parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  return { count, model, cases: cases.map((c) => ({ ...c, position: fromMoves(c.moves) })) };
});
const positions = sets[0].cases;

test("there are positions for every kind of network on the site", () => {
  const kinds = readdirSync(new URL("../../web/models/", import.meta.url)).map((name) => {
    const bytes = file(`../../web/models/${name}`);
    return inputPlanes(parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)));
  });
  assert.deepEqual([...new Set(kinds)].sort(), sets.map(({ count }) => count).sort());
});

test("scores match Python", () => {
  for (const { position, scores } of positions) {
    assert.deepEqual([score(position.grid, PLAYER_1), score(position.grid, PLAYER_2)], scores);
  }
});

test("results match Python in both modes", () => {
  for (const { position, firstToFour, pointsFull } of positions) {
    for (const [mode, expected] of [[MODE_FOUR, firstToFour], [MODE_POINTS, pointsFull]]) {
      const { over, winner } = outcome(position, mode);
      assert.deepEqual([over, winner], expected);
    }
  }
});

test("network input planes match Python", () => {
  for (const { count, model, cases } of sets) {
    assert.equal(inputPlanes(model), count);
    for (const { position, planes, points } of cases) {
      const mine = encode(position, count);
      const plane = (n) => mine.slice(n * CELLS, (n + 1) * CELLS);
      assert.equal(mine.length, count * CELLS);
      assert.ok(Math.abs(mine[PROGRESS_PLANE * CELLS] - position.moves.length / CELLS) < 1e-6);
      assert.deepEqual([0, 1, 2, 3, 4, 6, 7, 8, 9].map((n) => plane(n).join("")), planes);
      points.forEach((values, n) => assert.deepEqual([...plane(10 + n)].map((v) => v * 16), values));
    }
  }
});

test("network output matches Python", () => {
  for (const { count, model, cases } of sets) {
    for (const { position, q } of cases) {
      const mine = forward(model, encode(position, count));
      q.forEach((value, cell) => assert.ok(Math.abs(mine[cell] - value) < 1e-3, `${count} planes: ${mine[cell]} vs ${value}`));
    }
  }
});
