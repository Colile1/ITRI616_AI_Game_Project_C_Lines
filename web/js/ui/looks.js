// File: looks.js
// Purpose: The themes a visitor can choose, and reading a saved choice safely.
//          The colours themselves are in css/looks.css.
// Author: Colile

const NAMES = [
  ["classic", "Classic"], ["mono", "Black and white"], ["green", "Green"], ["wood", "Wood"],
  ["glass", "Glass"], ["midnight", "Midnight"], ["marble", "Marble"], ["ocean", "Ocean"],
];
const PAGE_OF = { wood: "warm", glass: "dark", midnight: "dark" }; // the others use the light page

export const BOARDS = NAMES.map(([id, label]) => ({ id, label }));
export const PIECES = [
  { id: "classic", label: "Blue and black" },
  { id: "mono", label: "Black and white" },
  { id: "green", label: "Dark green and rust" },
  { id: "wood", label: "Walnut and dark red" },
  { id: "glass", label: "Pale blue and amber glass" },
  { id: "midnight", label: "Soft blue and gold" },
  { id: "marble", label: "Slate and bronze" },
  { id: "ocean", label: "Navy and dark red" },
];
export const PAGES = [
  { id: "light", label: "Light" },
  { id: "warm", label: "Warm" },
  { id: "dark", label: "Dark" },
  { id: "auto", label: "Same as my device" },
];

/** Ready-made combinations: {id, label, board, pieces, page}. */
export const THEMES = NAMES.map(([id, label]) => ({ id, label, board: id, pieces: id, page: PAGE_OF[id] ?? "light" }));

const known = (list, id) => (list.some((entry) => entry.id === id) ? id : list[0].id);

/** Turn anything that was saved into a usable look: {board, pieces, page}. */
export function cleanLook(saved) {
  return { board: known(BOARDS, saved.board), pieces: known(PIECES, saved.pieces), page: known(PAGES, saved.page) };
}

/** The id of the ready-made theme with exactly this look, or null for a visitor's own mix. */
export function themeOf({ board, pieces, page }) {
  return THEMES.find((t) => t.board === board && t.pieces === pieces && t.page === page)?.id ?? null;
}
