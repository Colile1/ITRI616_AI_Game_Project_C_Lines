// File: ladder.js
// Purpose: Decide which opponent comes next.
// Author: Colile

/**
 * The next opponent to beat.
 * Inputs: opponents - all of them, easiest first; mode; record - results by opponent id;
 * after - id of the opponent just beaten, so that easier ones are not suggested.
 * Output: an opponent, or undefined when none is left.
 */
export function nextToBeat(opponents, mode, record, after = null) {
  const ladder = opponents.filter((o) => o.mode === mode);
  return ladder.slice(ladder.findIndex((o) => o.id === after) + 1).find((o) => !record[o.id]?.won);
}
