// File: lesson.js
// Purpose: The exercises of "Learn to play", without any page code. The right
//          answer is worked out by the game's own rules, so it cannot go stale.
// Author: Colile

import { CELLS, PLAYER_1, PLAYER_2, otherPlayer } from "../engine/board.js";
import { pointsGained, scoringCells } from "../engine/lines.js";
import { richestCells } from "../ai/greedy.js";

/** own and other are cells already taken: 0 is A1, 7 is H1, 8 is A2. */
export const EXERCISES = [
  {
    title: "Make a line",
    task: "You are the solid disc. Three in a row scores. Add a third piece to your line.",
    done: "That is a line of three, worth 0.25 points. Lines count across, down and diagonally.",
    own: [27, 28], other: [9, 44],
  },
  {
    title: "Longer is much better",
    task: "A three scores 0.25, but a four scores 1, a five 2 and a six 3. Find the cell that scores most.",
    done: "Four in a row: 1 point, as much as four separate threes.",
    own: [17, 18, 20, 46, 54], other: [56, 7, 43, 29, 39],
  },
  {
    title: "Spoil their plan",
    task: "You cannot score here, but the ring is about to make four. Take the cell it needs.",
    done: "Blocked. A cell the other side needs can be worth as much as scoring yourself.",
    own: [33, 11, 54], other: [34, 35, 36],
  },
  {
    title: "Two lines with one piece",
    task: "One piece can finish lines in several directions at once. Find the cell that finishes two.",
    done: "Two lines at once. Looking for cells like this is how games are won.",
    own: [26, 27, 36, 44], other: [0, 63, 49, 14],
  },
];

/** The position of an exercise, with the learner to move. Output: {grid, toMove}. */
export function positionOf({ own, other }) {
  const grid = new Int8Array(CELLS);
  own.forEach((cell) => { grid[cell] = PLAYER_1; });
  other.forEach((cell) => { grid[cell] = PLAYER_2; });
  return { grid, toMove: PLAYER_1 };
}

/** The cells that solve an exercise. */
export const answers = (exercise) => richestCells(positionOf(exercise));

/**
 * Try a cell.
 * Output: {right, text, grid, line}; grid has the piece placed when it is right,
 * and line holds the cells that scored.
 */
export function tryCell(exercise, cell) {
  const { grid, toMove } = positionOf(exercise);
  const gain = pointsGained(grid, cell, toMove), block = pointsGained(grid, cell, otherPlayer(toMove));
  if (!answers(exercise).includes(cell)) {
    const text = gain > 0 ? `That scores ${gain}. Another cell does better.` : block > 0 ? "That is in their way, but another cell matters more." : "Nothing happens there. Look at the pieces already in a line.";
    return { right: false, text: `${text} Try again.`, grid, line: [] };
  }
  grid[cell] = toMove;
  return { right: true, text: exercise.done, grid, line: gain > 0 ? scoringCells(grid, cell) : [] };
}
