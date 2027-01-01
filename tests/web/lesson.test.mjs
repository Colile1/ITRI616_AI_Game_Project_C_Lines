// File: lesson.test.mjs
// Purpose: Check that each exercise teaches what its words say.
// Author: Colile

import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY, PLAYER_1, PLAYER_2, cellName } from "../../web/js/engine/board.js";
import { pointsGained, runs } from "../../web/js/engine/lines.js";
import { EXERCISES, answers, positionOf, tryCell } from "../../web/js/ui/lesson.js";

const names = (exercise) => answers(exercise).map(cellName).sort();

test("the right cells are the ones the words describe", () => {
  assert.deepEqual(EXERCISES.map(names), [["C4", "F4"], ["D3"], ["F5"], ["E4"]]);
});

test("the points named in the words are the points scored", () => {
  const gains = EXERCISES.map((exercise) => pointsGained(positionOf(exercise).grid, answers(exercise)[0], PLAYER_1));
  assert.deepEqual(gains, [0.25, 1, 0, 0.5]);
  assert.equal(pointsGained(positionOf(EXERCISES[2]).grid, answers(EXERCISES[2])[0], PLAYER_2), 0.75);
});

test("no exercise starts with a finished line of the learner, or uses a cell twice", () => {
  for (const exercise of EXERCISES) {
    assert.ok(runs(positionOf(exercise).grid, PLAYER_1).every((run) => run.cells.length < 3), exercise.title);
    assert.equal(new Set([...exercise.own, ...exercise.other]).size, exercise.own.length + exercise.other.length);
  }
});

test("a wrong cell changes nothing and says why", () => {
  const [line, longer, block] = EXERCISES;
  assert.match(tryCell(line, 63).text, /Nothing happens/);
  assert.match(tryCell(longer, 38).text, /scores 0\.25\. Another/);
  const wrong = tryCell(block, 0);
  assert.equal(wrong.right, false);
  assert.equal(wrong.grid[0], EMPTY);
});

test("a right cell shows the line it made", () => {
  assert.deepEqual(tryCell(EXERCISES[0], 26).line.sort(), [26, 27, 28]);
  assert.deepEqual(tryCell(EXERCISES[2], 37).line, []);
});
