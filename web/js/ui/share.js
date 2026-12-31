// File: share.js
// Purpose: Pack a whole game into a link. The board has 64 cells, so every move
//          fits in one URL-safe character. The closing mark shows that a link
//          is whole, and stops chat apps trimming punctuation off the end.
// Author: Colile

import { MODE_FOUR, MODE_POINTS, PLAYER_1, PLAYER_2, fromMoves } from "../engine/board.js";
import { outcome } from "../engine/rules.js";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const END = "z";
const MODE_CODES = { p: MODE_POINTS, f: MODE_FOUR };

/** Moves as text, one character each, and back again. */
export const packMoves = (moves) => moves.map((cell) => ALPHABET[cell]).join("");
export const unpackMoves = (text) => [...text].map((char) => ALPHABET.indexOf(char));

/** Link fragment for a game. Input: {mode, opponentId, human, moves}. */
export function encodeGame({ mode, opponentId, human, moves }) {
  const code = Object.keys(MODE_CODES).find((key) => MODE_CODES[key] === mode);
  return `g=${code}.${human}.${opponentId}.${packMoves(moves)}.${END}`;
}

/**
 * Read a link fragment back into a game.
 * Links made before the closing mark existed still open.
 * Output: {mode, opponentId, human, moves}, or null when the link is damaged or
 * describes a game that could not have been played.
 */
export function decodeGame(fragment) {
  const match = /^#?g=([pf])\.([12])\.([\w-]+)\.([\w-]*)(?:\.z)?$/.exec(fragment);
  if (!match) return null;
  const mode = MODE_CODES[match[1]];
  const moves = unpackMoves(match[4]);
  try {
    fromMoves(moves);
    if (moves.length && outcome(fromMoves(moves.slice(0, -1)), mode).over) return null;
  } catch {
    return null;
  }
  return { mode, opponentId: match[3], human: Number(match[2]) === 1 ? PLAYER_1 : PLAYER_2, moves };
}
