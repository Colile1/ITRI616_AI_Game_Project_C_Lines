// File: puzzle.js
// Purpose: The daily puzzle without any page code: which one is today's, whether
//          a move keeps the win, the defender's reply, and the solving streak.
// Author: Colile

import { fromMoves, otherPlayer, play } from "../engine/board.js";
import { winningCells } from "../engine/lines.js";
import { searchMove } from "../ai/search.js";
import { winningMoves, winsWith } from "../ai/solver.js";
import { unpackMoves } from "./share.js";

const DAY_MS = 86400000;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const FIRST_DAY = Date.UTC(2026, 11, 31); // puzzle 1

/** Today's puzzle number, by the calendar on the visitor's device. */
export function todaysNumber(now = new Date()) {
  return Math.max(1, Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - FIRST_DAY) / DAY_MS) + 1);
}

/**
 * The date a puzzle belongs to, such as "31 December 2026". Input: short - "31 Dec".
 * Written by hand: asking the browser costs a slow phone a tenth of a second.
 */
export function puzzleDate(number, short = false) {
  const date = new Date(FIRST_DAY + (number - 1) * DAY_MS);
  const month = MONTHS[date.getUTCMonth()];
  return short ? `${date.getUTCDate()} ${month.slice(0, 3)}` : `${date.getUTCDate()} ${month} ${date.getUTCFullYear()}`;
}

/** Puzzle number from a link such as "#12". Output: a published number, else today's. */
export function numberFromLink(hash, today) {
  const number = /^#\d{1,6}$/.test(hash) ? Number(hash.slice(1)) : today;
  return number >= 1 && number <= today ? number : today;
}

export class Puzzle {
  /** Inputs: n - moves allowed; moves - packed text from data/puzzles.json. */
  constructor({ n, moves }) {
    this.position = fromMoves(unpackMoves(moves));
    this.solver = this.position.toMove;
    this.left = n;
    this.solved = false;
  }

  /** The move that keeps the win. */
  get answer() { return winningMoves(this.position, this.left)[0]; }

  /**
   * Try a cell.
   * Output: true when it keeps the win; the defender has then replied, or the
   * puzzle is solved. False leaves the position as it was.
   */
  attempt(cell) {
    if (this.solved) throw new Error("This puzzle is solved");
    if (!winsWith(this.position, cell, this.left)) return false;
    this.solved = winningCells(this.position.grid, this.solver).includes(cell);
    this.position = play(this.position, cell);
    if (this.solved) return true;
    this.left -= 1;
    this.position = play(this.position, this.defence());
    return true;
  }

  /** The reply: block a four if there is one, else the search opponent's choice. */
  defence() {
    return winningCells(this.position.grid, otherPlayer(this.position.toMove))[0] ?? searchMove(this.position);
  }
}

/**
 * Days in a row solved on the day, without the answer being shown.
 * Inputs: results - {number: {tries, helped, onTime}}; today. A streak is still
 * alive when only today's puzzle is open.
 */
export function streak(results, today) {
  const counts = (number) => Boolean(results[number]?.onTime && !results[number].helped);
  let number = counts(today) ? today : today - 1;
  let days = 0;
  for (; counts(number); number--) days++;
  return days;
}

/** One sentence about a solved puzzle. */
export function resultText({ tries, helped }) {
  if (helped) return "Solved with help.";
  return tries === 1 ? "Solved on the first try." : `Solved in ${tries} tries.`;
}

/** Message to send to a friend. It does not give the answer away. */
export function shareText(number, result, link) {
  return `C_lines puzzle ${number}: ${resultText(result).toLowerCase()} Can you?\n${link}`;
}
