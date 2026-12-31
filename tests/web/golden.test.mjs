// File: golden.test.mjs
// Purpose: Prove the browser engine and network agree with the Python project on
//          positions exported by scripts/export_web.py.
// Author: Colile

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CELLS, MODE_FOUR, MODE_POINTS, PLAYER_1, PLAYER_2, fromMoves } from "../../web/js/engine/board.js";
import { score } from "../../web/js/engine/lines.js";
import { outcome } from "../../web/js/engine/rules.js";
import { PLANES, encode } from "../../web/js/ai/encoding.js";
import { forward, parseModel } from "../../web/js/ai/network.js";

const file = (path) => readFileSync(new URL(path, import.meta.url));
const { model: modelId, cases } = JSON.parse(file("fixtures/golden.json"));
const positions = cases.map((c) => ({ ...c, position: fromMoves(c.moves) }));
const bytes = file(`../../web/models/${modelId}.bin`);
const model = parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
const PROGRESS_PLANE = 5;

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
  for (const { position, planes } of positions) {
    const mine = encode(position);
    const rows = Array.from({ length: PLANES }, (_, n) => mine.slice(n * CELLS, (n + 1) * CELLS).join(""));
    assert.ok(Math.abs(mine[PROGRESS_PLANE * CELLS] - position.moves.length / CELLS) < 1e-6);
    assert.deepEqual(rows.filter((_, n) => n !== PROGRESS_PLANE), planes);
  }
});

test("network output matches Python", () => {
  for (const { position, q } of positions) {
    const mine = forward(model, encode(position));
    q.forEach((value, cell) => assert.ok(Math.abs(mine[cell] - value) < 1e-3, `${mine[cell]} vs ${value}`));
  }
});
