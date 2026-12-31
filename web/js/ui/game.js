// File: game.js
// Purpose: The state of one game, with no page code, so it can be tested alone.
// Author: Colile

import { EMPTY, MODE_POINTS, PLAYER_1, PLAYER_2, fromMoves, newPosition, otherPlayer, play } from "../engine/board.js";
import { pointsGained, score, scoringCells } from "../engine/lines.js";
import { decidingLine, outcome } from "../engine/rules.js";

export const FRIEND = "friend"; // opponentId of someone playing by link on another device

export class Game {
  /** Inputs: mode; opponentId - null for two people; human - the visitor's player number. */
  constructor({ mode, opponentId = null, human = PLAYER_1, moves = [] }) {
    this.mode = mode;
    this.opponentId = opponentId;
    this.human = human;
    this.position = moves.length ? fromMoves(moves) : newPosition();
  }

  get moves() { return this.position.moves; }
  get result() { return outcome(this.position, this.mode); }
  get scores() { return [PLAYER_1, PLAYER_2].map((player) => score(this.position.grid, player)); }
  get winningLine() { return decidingLine(this.position.grid, this.result.winner); }

  get isFriend() { return this.opponentId === FRIEND; }

  /** True once the visitor has made a move, so there is something to lose. */
  get started() {
    const againstComputer = this.opponentId !== null && !this.isFriend;
    return this.moves.length >= (againstComputer ? this.human : 1); // the second player moves second
  }

  /**
   * What the last move of each side scored, in the points game.
   * Output: array of {player, points, cells}, oldest first; moves that scored nothing are left out.
   */
  get gains() {
    if (this.mode !== MODE_POINTS) return [];
    const { grid } = this.position;
    return this.moves.slice(-2).map((cell) => {
      const before = grid.slice();
      before[cell] = EMPTY;
      return { cell, player: grid[cell], points: pointsGained(before, cell, grid[cell]), cells: scoringCells(grid, cell) };
    }).filter((gain) => gain.points > 0);
  }

  /** True when this game goes on from another one, such as a friend's reply. */
  continues(other) {
    return this.mode === other.mode && this.opponentId === other.opponentId && this.human === other.human
      && other.moves.every((cell, n) => cell === this.moves[n]);
  }

  /** True when the person at this screen should move now. */
  get humanToMove() {
    return !this.result.over && (this.opponentId === null || this.position.toMove === this.human);
  }

  /** Play a cell. Raises when the game is over or the cell is taken. */
  place(cell) {
    if (this.result.over) throw new Error("This game is over");
    this.position = play(this.position, cell);
  }

  /** How many moves an undo takes back: the AI's reply goes with the visitor's move. */
  get undoSize() {
    if (this.opponentId === null) return Math.min(1, this.moves.length);
    // Only a move that has not been sent yet can be taken back from a friend.
    if (this.isFriend) return this.moves.length && !this.sent && this.position.toMove !== this.human ? 1 : 0;
    let n = this.moves.length;
    do n--; while (n >= 0 && (n % 2 === 0 ? PLAYER_1 : PLAYER_2) !== this.human);
    return n < 0 ? 0 : this.moves.length - n;
  }

  /** Take back the last turn. */
  undo() {
    this.position = fromMoves(this.moves.slice(0, this.moves.length - this.undoSize));
  }

  /** The visitor's result: "won", "lost" or "drew"; null while playing or with two people. */
  get humanResult() {
    const { over, winner } = this.result;
    if (!over || this.opponentId === null) return null;
    if (winner === null) return "drew";
    return winner === this.human ? "won" : "lost";
  }

  get ai() { return otherPlayer(this.human); }
}
