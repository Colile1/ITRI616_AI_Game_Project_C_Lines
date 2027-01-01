// File: panel.js
// Purpose: The words and numbers beside the board.
// Author: Colile

import { EMPTY, MODE_POINTS, PLAYER_1, PLAYER_2, cellName } from "../engine/board.js";

const RESULT_WORDS = { won: "You won", lost: "You lost", drew: "It is a draw" };

/** What to call each player. Output: array indexed by player number. */
export function playerNames(game, opponent) {
  if (game.opponentId === null) return ["", "Disc", "Ring"];
  const names = ["", "", ""];
  names[game.human] = "You";
  names[game.ai] = game.isFriend ? "Your friend" : opponent.name;
  return names;
}

/** One sentence saying what is happening. */
export function statusText(game, names, thinking) {
  const { over, winner, tieBreak } = game.result;
  if (!over) {
    const gain = game.gains.find(({ cell }) => cell === game.moves.at(-1));
    const news = gain ? `${names[gain.player]} scored ${gain.points}. ` : "";
    return news + turnText(game, names, thinking);
  }
  const headline = RESULT_WORDS[game.humanResult] ?? (winner ? `${names[winner]} wins` : RESULT_WORDS.drew);
  return `${headline}${tieBreak && winner ? " on the tie-break" : ""}${finalScore(game)}.`;
}

/** The result in numbers, the winner's first. Empty in the game without points. */
function finalScore({ mode, scores }) {
  return mode === MODE_POINTS ? `, ${Math.max(...scores)} to ${Math.min(...scores)}` : "";
}

/** How much of a points game is left, which ends when the board is full. */
export function cellsLeftText({ mode, position, result }) {
  if (mode !== MODE_POINTS || result.over) return "";
  const left = position.grid.filter((owner) => owner === EMPTY).length;
  return `${left} ${left === 1 ? "cell" : "cells"} left. The higher score wins when the board is full.`;
}

/** Whose turn it is. */
function turnText(game, names, thinking) {
  if (game.isFriend && !game.humanToMove) return "Waiting for your friend.";
  if (thinking) return `${names[game.ai]} is thinking`;
  if (!game.humanToMove || game.opponentId === null) return `${names[game.position.toMove]} to move`;
  return game.started ? "Your turn." : "Your turn. Choose an empty cell.";
}

/** Fill the two player tiles. Inputs: root; game; names; showScores. */
export function drawPlayers(root, game, names, showScores) {
  root.replaceChildren(...[PLAYER_1, PLAYER_2].map((player) => {
    const tile = document.createElement("div");
    tile.className = `player${!game.result.over && game.position.toMove === player ? " to-move" : ""}`;
    const key = document.createElement("span");
    key.className = `piece-key p${player}`;
    const name = document.createElement("span");
    name.className = "player-name";
    name.textContent = names[player];
    tile.append(key, name);
    if (showScores) {
      const points = document.createElement("span");
      points.className = "player-score";
      const gain = document.createElement("small"); // always there, so the tile keeps its height
      const scored = game.gains.find((one) => one.player === player);
      gain.textContent = scored ? `+${scored.points}` : "";
      points.append(String(game.scores[player - 1]), gain);
      tile.append(points);
    }
    return tile;
  }));
}

/** The visitor's record against one opponent, as a sentence. */
export function recordText(line, name) {
  if (!line) return "";
  return `Your record against ${name}: ${line.won} won, ${line.lost} lost, ${line.drew} drawn. Saved on this device only.`;
}

/** Numbered move list, two moves to a line. */
export function moveListText(moves) {
  const lines = [];
  for (let n = 0; n < moves.length; n += 2) {
    lines.push(`${n / 2 + 1}. ${moves.slice(n, n + 2).map(cellName).join("  ")}`);
  }
  return lines.join("\n") || "No moves yet";
}

/**
 * The network's opinion of the position.
 * Inputs: values - number per empty cell for the player to move; toMove; names.
 * Output: {share, text}; share is player 1's part of the bar, 0 to 1.
 */
export function opinion(values, toMove, names) {
  const best = Math.tanh(Math.max(...values.filter((v) => v !== null)));
  const lead = toMove === PLAYER_1 ? best : -best;
  const size = Math.abs(lead);
  const ahead = names[lead > 0 ? PLAYER_1 : PLAYER_2];
  const verb = ahead === "You" ? "are" : "is";
  const degree = size < 0.1 ? null : size < 0.35 ? "slightly ahead" : size < 0.7 ? "ahead" : "far ahead";
  return { share: (lead + 1) / 2, text: `The network's opinion: ${degree ? `${ahead} ${verb} ${degree}` : "about even"}.` };
}
