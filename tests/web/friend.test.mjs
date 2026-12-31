// File: friend.test.mjs
// Purpose: Check play by link and unfinished games without a browser.
// Author: Colile

import assert from "node:assert/strict";
import { test } from "node:test";
import { MODE_FOUR, PLAYER_1, PLAYER_2 } from "../../web/js/engine/board.js";
import { friendLink, sendLink, sendText, welcomeText } from "../../web/js/ui/friend.js";
import { FRIEND, Game } from "../../web/js/ui/game.js";
import { decodeGame } from "../../web/js/ui/share.js";
import { loadGame, saveGame } from "../../web/js/ui/storage.js";

const PAGE = "https://example.test/c-lines/";
const receive = (link) => new Game(decodeGame(new URL(link).hash));

test("two people finish a game by passing links", () => {
  let game = new Game({ mode: MODE_FOUR, opponentId: FRIEND, human: PLAYER_1 });
  for (const cell of [0, 8, 1, 9, 2, 10, 3]) {
    assert.equal(game.humanToMove, true);
    game.place(cell);
    assert.equal(game.humanToMove, false);
    game = receive(friendLink(PAGE, game));
  }
  assert.equal(game.human, PLAYER_2);
  assert.equal(game.humanResult, "lost");
  assert.match(welcomeText(game), /D1\. The game is over/);
});

test("an invitation lets the friend start", () => {
  const mine = new Game({ mode: MODE_FOUR, opponentId: FRIEND, human: PLAYER_2 });
  assert.equal(mine.humanToMove, false);
  assert.match(sendText(mine), /invitation/);
  const theirs = receive(friendLink(PAGE, mine));
  assert.equal(theirs.humanToMove, true);
  assert.match(welcomeText(theirs), /You start/);
});

test("a move can be taken back only before it is sent", () => {
  const game = new Game({ mode: MODE_FOUR, opponentId: FRIEND, human: PLAYER_1, moves: [0, 1] });
  assert.equal(game.undoSize, 0, "the friend's move stays");
  game.place(2);
  assert.equal(game.undoSize, 1);
  game.sent = true;
  assert.equal(game.undoSize, 0);
});

test("links end in a letter, and older links still open", () => {
  const link = friendLink(PAGE, new Game({ mode: MODE_FOUR, opponentId: FRIEND, moves: [0, 62] }));
  assert.match(link, /[a-z]$/);
  assert.deepEqual(decodeGame("#g=f.1.friend.A-").moves, [0, 62]);
});

test("sending falls back from the share sheet to copying", async () => {
  const clipboard = { writeText: async () => {} };
  const share = (name) => async () => { throw Object.assign(new Error(), { name }); };
  assert.equal(await sendLink(PAGE, { share: async () => {}, clipboard }, true), "shared");
  assert.equal(await sendLink(PAGE, { share: async () => {}, clipboard }, false), "copied");
  assert.equal(await sendLink(PAGE, { share: share("AbortError"), clipboard }, true), "cancelled");
  assert.equal(await sendLink(PAGE, { share: share("NotAllowedError"), clipboard }, true), "copied");
  assert.equal(await sendLink(PAGE, {}, false), "blocked");
});

test("an unfinished game is kept, even when storage was damaged", () => {
  const data = { "c-lines.game": "{broken" };
  const store = { getItem: (key) => data[key] ?? null, setItem: (key, value) => { data[key] = value; } };
  assert.equal(loadGame(store), "");
  saveGame(store, "g=f.1.four-1.AB.z");
  assert.equal(loadGame(store), "g=f.1.four-1.AB.z");
});
