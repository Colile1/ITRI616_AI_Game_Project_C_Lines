// File: friend.js
// Purpose: Play someone on another device by passing a link back and forth.
//          The link holds the whole game, so no server is involved.
// Author: Colile

import { cellName } from "../engine/board.js";
import { encodeGame } from "./share.js";

const SHAPES = ["", "the solid disc", "the ring"]; // not colours: a friend may use another theme

/** Link that hands the turn to the friend. Inputs: page - address of the Play page; game. */
export function friendLink(page, game) {
  const url = new URL(page);
  url.hash = encodeGame({ mode: game.mode, opponentId: game.opponentId, human: game.ai, moves: game.moves });
  return url.href;
}

/** What to tell someone who has just opened a friend's link. */
export function welcomeText(game) {
  const shape = `You are ${SHAPES[game.human]}.`;
  if (!game.moves.length) return `A friend invited you to a game. ${shape} You start.`;
  const last = `Your friend played ${cellName(game.moves.at(-1))}.`;
  if (game.result.over) return `${last} The game is over.`;
  return game.humanToMove ? `${last} ${shape}` : "This link is for your friend. Send it to them to carry on.";
}

/** Why the link has to be sent now, shown beside the Send button. */
export function sendText(game) {
  if (game.result.over) return "Send the last move, so your friend sees how it ended.";
  return game.moves.length
    ? "Your move is made. Send it to your friend, then open the link they send back."
    : "Send the invitation, then open the link your friend sends back.";
}

/**
 * Offer the phone's share sheet, or copy the link where there is none.
 * Inputs: link; device - the browser's navigator; isPhone - true on touch screens.
 * Output: "shared", "copied", "cancelled" or "blocked".
 */
export async function sendLink(link, device, isPhone) {
  if (isPhone && device.share) {
    try {
      await device.share({ title: "C_lines", text: "Your turn in C_lines", url: link });
      return "shared";
    } catch (err) {
      if (err.name === "AbortError") return "cancelled";
    }
  }
  try {
    await device.clipboard.writeText(link);
    return "copied";
  } catch {
    return "blocked";
  }
}
