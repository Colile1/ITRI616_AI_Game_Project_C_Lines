// File: game.js
// Purpose: The state of one game, with no page code, so it can be tested alone.
// Author: Colile

import { PLAYER_1, PLAYER_2, fromMoves, newPosition, otherPlayer, play } from "../engine/board.js";
import { score } from "../engine/lines.js";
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
