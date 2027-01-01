// File: storage.js
// Purpose: Remember results and choices in this browser. Nothing leaves the
//          device. Every call survives storage being blocked or damaged.
// Author: Colile

const RECORD_KEY = "c-lines.record";
const SETUP_KEY = "c-lines.setup";
const PUZZLE_KEY = "c-lines.puzzles";
const GAME_KEY = "c-lines.game";
const ASIDE_KEY = "c-lines.aside";
const LOOK_KEY = "c-lines.look"; // also read by look-boot.js
const SOUND_KEY = "c-lines.sound";
const SEEN_KEY = "c-lines.seen";
const ALL_KEYS = [RECORD_KEY, SETUP_KEY, PUZZLE_KEY, GAME_KEY, ASIDE_KEY, LOOK_KEY, SOUND_KEY, SEEN_KEY];

/** Read a stored object. Output: the object, or {} when absent or unreadable. */
function read(store, key) {
  try {
    const value = JSON.parse(store.getItem(key));
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

/** Save an object. Output: false when the browser refuses. */
function write(store, key, value) {
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Forget everything this site saved. Other sites on the same address are left alone. */
export function deleteAll(store) {
  ALL_KEYS.forEach((key) => store.removeItem(key));
}

/** The browser's storage, or a stand-in when access is blocked. */
export function openStore() {
  try {
    return window.localStorage;
  } catch {
    return { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  }
}

export const loadSetup = (store) => read(store, SETUP_KEY);
export const saveSetup = (store, setup) => write(store, SETUP_KEY, setup);
/** The chosen look: {board, pieces, page}, not yet checked. */
export const loadLook = (store) => read(store, LOOK_KEY);
export const saveLook = (store, look) => write(store, LOOK_KEY, look);
/** Whether sounds are on. They start off. */
export const loadSound = (store) => read(store, SOUND_KEY).on === true;
export const saveSound = (store, on) => write(store, SOUND_KEY, { on });
/** Whether the visitor has finished or closed the welcome. */
export const loadSeen = (store) => read(store, SEEN_KEY).welcome === true;
export const saveSeen = (store) => write(store, SEEN_KEY, { welcome: true });
export const loadRecord = (store) => read(store, RECORD_KEY);
export const saveRecord = (store, record) => write(store, RECORD_KEY, record);

/** The unfinished game, as a link fragment, or "" when there is none. */
export const loadGame = (store) => read(store, GAME_KEY).fragment ?? "";
export const saveGame = (store, fragment) => write(store, GAME_KEY, { fragment });

/** An unfinished game that another one replaced, in the same form. */
export const loadAside = (store) => read(store, ASIDE_KEY).fragment ?? "";
export const saveAside = (store, fragment) => write(store, ASIDE_KEY, { fragment });

export const loadPuzzles = (store) => read(store, PUZZLE_KEY);
export const savePuzzles = (store, results) => write(store, PUZZLE_KEY, results);

/** Keep the first result for a puzzle; solving it again changes nothing. */
export function savePuzzle(store, number, result) {
  const results = loadPuzzles(store);
  if (!results[number]) write(store, PUZZLE_KEY, { ...results, [number]: result });
}

/** Add one finished game. Input: result - "won", "lost" or "drew". Output: new record. */
export function addResult(store, opponentId, result) {
  const record = loadRecord(store);
  const line = { won: 0, lost: 0, drew: 0, ...record[opponentId] };
  line[result] += 1;
  record[opponentId] = line;
  write(store, RECORD_KEY, record);
  return record;
}
