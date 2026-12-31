// File: review-list.js
// Purpose: Show the review of a finished game as a short list of moves to revisit.
// Author: Colile

import { cellName } from "../engine/board.js";

const NOTHING_FOUND = "No costly mistakes found. The other side simply built more.";
const NOTHING_FOUND_WON = "Well played: no costly mistakes found.";

/**
 * Fill the review panel.
 * Inputs: root; findings - from reviewGame; won - did the visitor win;
 * onOpen - called with a finding when its button is pressed.
 */
export function drawReview(root, findings, won, onOpen) {
  if (!findings.length) {
    const line = document.createElement("p");
    line.className = "hint";
    line.textContent = won ? NOTHING_FOUND_WON : NOTHING_FOUND;
    root.replaceChildren(line);
    return;
  }
  const intro = document.createElement("p");
  intro.className = "hint";
  intro.textContent = findings.length === 1 ? "Where it went wrong:" : "The moves that cost you most:";
  const list = document.createElement("ul");
  list.className = "review-list";
  list.append(...findings.map((finding) => {
    const item = document.createElement("li");
    const text = document.createElement("span");
    text.textContent = `Move ${finding.index + 1}, ${cellName(finding.played)}. ${finding.text}`;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn-secondary";
    button.textContent = "Show me";
    button.setAttribute("aria-label", `Show move ${finding.index + 1} on the board`);
    button.addEventListener("click", () => onOpen(finding));
    item.append(text, button);
    return item;
  }));
  root.replaceChildren(intro, list);
}
