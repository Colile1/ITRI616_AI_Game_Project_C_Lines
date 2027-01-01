// File: transfer.js
// Purpose: Pack a player's progress into a link, read it back, and add it to
//          what another device already has. The rules for adding never lower a
//          number and give the same answer in any order, so a link can be opened
//          twice. Reasons: docs/plans/005-move-my-progress.md.
// Author: Colile

import { decodeGame } from "./share.js";
import { cleanLook } from "./looks.js";
import { loadAside, loadGame, loadLook, loadPuzzles, loadRecord, saveAside, saveGame, saveLook, savePuzzles, saveRecord } from "./storage.js";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const NONE = ALPHABET[0];        // no result for this puzzle
const MAX_TRIES = 15;            // more tries than this are stored as 15
const MAX_PUZZLES = 4000;        // about eleven years of days
const MAX_GAMES = 1000000;       // anything above this is not a real record
const OPPONENT_ID = /^[a-z]+-\d{1,3}$/;
const LINK = /^#?(p=1&r=([\w.~-]*)&z=([\w-]*)&l=([a-z.]*)&g=([\w.-]*))&c=([\w-]{4})$/;

/** Four letters that change when any part of the text is lost or altered. */
function checkMark(text) {
  let sum = 0x811c9dc5;
  for (const char of text) sum = Math.imul(sum ^ char.charCodeAt(0), 0x01000193) >>> 0;
  return [0, 6, 12, 18].map((shift) => ALPHABET[(sum >>> shift) & 63]).join("");
}

/** One puzzle result as one letter. */
function packResult({ tries = 1, helped = false, onTime = false }) {
  const counted = Math.min(MAX_TRIES, Math.max(1, Math.floor(tries) || 1));
  return ALPHABET[1 + (counted - 1) * 4 + (helped ? 2 : 0) + (onTime ? 1 : 0)];
}

function unpackResult(letter) {
  const code = ALPHABET.indexOf(letter) - 1;
  if (code < 0 || code >= MAX_TRIES * 4) return null;
  return { tries: Math.floor(code / 4) + 1, helped: (code & 2) > 0, onTime: (code & 1) > 0 };
}

const played = ({ won, lost, drew }) => won + lost + drew;
const isCount = (n) => Number.isInteger(n) && n >= 0 && n <= MAX_GAMES;

/** Keep only entries that a game could have written. Output: {id: {won, lost, drew}}. */
function cleanRecord(record) {
  return Object.fromEntries(Object.entries(record)
    .filter(([id, line]) => OPPONENT_ID.test(id) && line && [line.won, line.lost, line.drew].every(isCount))
    .map(([id, { won, lost, drew }]) => [id, { won, lost, drew }]));
}

/** Puzzle results with a usable number. Output: {number: result}. */
function cleanPuzzles(results) {
  return Object.fromEntries(Object.entries(results)
    .filter(([number, result]) => /^[1-9]\d{0,3}$/.test(number) && Number(number) <= MAX_PUZZLES && result && typeof result === "object"));
}

/** Everything worth moving, as the part of a link after the "#". Input: store. */
export function packProgress(store) {
  const record = Object.entries(cleanRecord(loadRecord(store)))
    .map(([id, { won, lost, drew }]) => [id, won, lost, drew].join(".")).join("~");
  const results = cleanPuzzles(loadPuzzles(store));
  const last = Math.max(0, ...Object.keys(results).map(Number));
  const puzzles = Array.from({ length: last }, (_, n) => (results[n + 1] ? packResult(results[n + 1]) : NONE)).join("");
  const chosen = loadLook(store);
  const { board, pieces, page } = cleanLook(chosen);
  const look = chosen.board ? [board, pieces, page].join(".") : "";
  const body = `p=1&r=${record}&z=${puzzles}&l=${look}&g=${loadGame(store).replace(/^g=/, "")}`;
  return `${body}&c=${checkMark(body)}`;
}

/** True when a link fragment is meant to carry progress, damaged or not. */
export const isProgress = (fragment) => /^#?p=\d/.test(fragment);

/**
 * Read a link fragment made by packProgress.
 * Output: {record, puzzles, look, game}, or null when it is damaged. look is
 * null and game "" when there is none.
 */
export function readProgress(fragment) {
  const match = LINK.exec(fragment);
  if (!match || checkMark(match[1]) !== match[6]) return null;
  const [, , record, puzzles, look, game] = match;
  if (puzzles.length > MAX_PUZZLES) return null;
  const lines = record.split("~").filter(Boolean).map((line) => line.split("."));
  const [board, pieces, page] = look.split(".");
  return {
    record: cleanRecord(Object.fromEntries(lines.map(([id, won, lost, drew]) => [id, { won: Number(won), lost: Number(lost), drew: Number(drew) }]))),
    puzzles: Object.fromEntries([...puzzles].map((letter, n) => [n + 1, unpackResult(letter)]).filter(([, result]) => result)),
    look: look ? cleanLook({ board, pieces, page }) : null,
    game: decodeGame(`g=${game}`) ? `g=${game}` : "",
  };
}

/** The further of two records against one opponent. */
function longer(a, b) {
  if (!a || !b) return a ?? b;
  const gap = played(a) - played(b) || a.won - b.won || a.drew - b.drew;
  return gap >= 0 ? a : b;
}

/** The better of two results for one puzzle: on the day, without help, in fewer tries. */
function better(a, b) {
  if (!a || !b) return a ?? b;
  const rank = ({ tries, helped, onTime }) => (onTime && !helped ? 200 : 0) + (helped ? 0 : 100) + (onTime ? 50 : 0) - Math.min(MAX_TRIES, tries);
  return rank(a) >= rank(b) ? a : b;
}

const join = (mine, theirs, pick) =>
  Object.fromEntries([...new Set([...Object.keys(mine), ...Object.keys(theirs)])].map((key) => [key, pick(mine[key], theirs[key])]));

/**
 * Add progress from a link to this device.
 * Inputs: store; progress - from readProgress.
 * Output: false when the browser refuses to save.
 */
export function addProgress(store, { record, puzzles, look, game }) {
  const saved = saveRecord(store, join(cleanRecord(loadRecord(store)), record, longer))
    && savePuzzles(store, join(cleanPuzzles(loadPuzzles(store)), puzzles, better));
  if (!saved) return false;
  if (look && !loadLook(store).board) saveLook(store, look);
  if (game && game !== loadGame(store) && game !== loadAside(store)) {
    if (!loadGame(store)) saveGame(store, game);
    else if (!loadAside(store)) saveAside(store, game);
  }
  return true;
}

/** Totals to show a player. Inputs: {record, puzzles}. Output: {games, won, solved}. */
export function totals({ record, puzzles }) {
  const lines = Object.values(cleanRecord(record));
  return {
    games: lines.reduce((sum, line) => sum + played(line), 0),
    won: lines.reduce((sum, line) => sum + line.won, 0),
    solved: Object.values(cleanPuzzles(puzzles)).filter((result) => !result.helped).length,
  };
}
