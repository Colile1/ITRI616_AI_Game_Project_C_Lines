// File: play.js
// Purpose: Wire the Play page together: choices, game, AI and board.
// Author: Colile

import { MODE_FOUR, MODE_POINTS, PLAYER_1, cellName } from "./engine/board.js";
import { threats } from "./engine/lines.js";
import { startAi } from "./ui/ai-client.js";
import { BoardView } from "./ui/board-view.js";
import { friendLink, sendLink, sendText, welcomeText } from "./ui/friend.js";
import { FRIEND, Game } from "./ui/game.js";
import { setUpInstall } from "./ui/install.js";
import { nextToBeat } from "./ui/ladder.js";
import { cellsLeftText, drawPlayers, moveListText, opinion, playerNames, recordText, statusText } from "./ui/panel.js";
import { drawReview } from "./ui/review-list.js";
import { decodeGame, encodeGame } from "./ui/share.js";
import { playSound } from "./ui/sound.js";
import { addResult, loadAside, loadGame, loadRecord, loadSetup, openStore, saveAside, saveGame, saveSeen, saveSetup } from "./ui/storage.js";

const MIN_THINK_MS = 350; // a reply faster than this is easy to miss
const TWO_PLAYERS = "two-players";
const PEOPLE = [
  { id: TWO_PLAYERS, label: "Two people, one device", note: "Take turns on the same screen." },
  { id: FRIEND, label: "A friend, by link", note: "Each of you plays on your own device. Make a move, send the link, and your friend's reply comes back as a link." },
];
const byId = (id) => document.getElementById(id);
const store = openStore();
const ask = startAi();
const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

let config, view, game;
let turn = 0;          // raised on every change, so late AI answers are ignored
let thinking = false;
let overlayValues = null;
let hintCell = null;
let hintNote = "";     // why that cell is marked, when a review marked it
let replay = null;     // {moves, step} while stepping through a finished or shared game

const opponentOf = (g) => config.opponents.find((o) => o.id === g.opponentId) ?? null;
/** The network that explains a position: the opponent's own, or the mode's best. */
const analystModel = () => opponentOf(game)?.model ?? config.modes[game.mode].analyst;

function fail(err) {
  showBanner(byId("page-banner"), `${err.message}. Check your connection, then press New game.`);
}

function draw() {
  const names = playerNames(game, opponentOf(game));
  const { over } = game.result;
  const { grid, toMove } = game.position;
  const urgent = byId("show-threats").checked && !over ? threats(grid, toMove) : {};
  view.draw({
    grid, names,
    playable: game.humanToMove && !thinking && !replay,
    values: over ? null : overlayValues,
    marks: { last: game.moves.slice(-1), line: over ? game.winningLine : [], scored: over ? [] : game.gains.flatMap((gain) => gain.cells), hint: hintCell === null ? [] : [hintCell], ...urgent },
  });
  byId("status").textContent = replay
    ? `Move ${replay.step} of ${replay.moves.length}. ${hintCell !== null ? hintNote : ""}${over ? statusText(game, names, false) : ""}`
    : hintCell !== null ? `Try ${cellName(hintCell)}.` : statusText(game, names, thinking);
  byId("status").classList.toggle("result", over && !replay);
  drawPlayers(byId("players"), game, names, game.mode === MODE_POINTS);
  byId("cells-left").textContent = cellsLeftText(game);
  byId("cells-left").hidden = game.mode !== MODE_POINTS;
  byId("move-list").textContent = moveListText(game.moves);
  byId("undo").disabled = thinking || game.undoSize === 0;
  byId("hint").hidden = over;
  byId("hint").disabled = !game.humanToMove || thinking || game.isFriend;
  byId("share").disabled = game.moves.length === 0;
  byId("share").hidden = game.isFriend;
  byId("review-game").hidden = !game.humanResult;
  const next = nextOpponent();
  byId("next-opponent").hidden = !next;
  byId("next-opponent").textContent = next ? `Play ${next.name} next` : "";
  byId("new-game").className = next ? "btn-secondary" : "btn-primary"; // one main button at a time
  byId("new-game").textContent = over ? "Play again" : "New game";
  byId("change-opponent").hidden = !over;
  byId("setup").hidden = replay !== null || game.started;
  drawAside(over);
  byId("show-values").disabled = game.isFriend; // help from the AI would not be fair on a friend
  byId("friend-block").hidden = !game.isFriend || game.humanToMove;
  byId("friend-text").textContent = sendText(game);
  byId("game-controls").hidden = replay !== null;
  byId("replay-controls").hidden = replay === null;
  byId("play-from-here").hidden = game.isFriend; // a friend's game cannot fork
  byId("record").textContent = recordText(loadRecord(store)[game.opponentId], names[game.ai]);
  drawOverlayNotes(names, over);
}

/** Who to play after a win against the computer. */
const nextOpponent = () => (opponentOf(game) && game.humanResult === "won"
  ? nextToBeat(config.opponents, game.mode, loadRecord(store), game.opponentId) : undefined);

/** Offer the game that was replaced, except while the visitor is busy with a new one. */
function drawAside(over) {
  const kept = knownGame(loadAside(store));
  const busy = replay || (game.started && !over && !game.isFriend);
  byId("aside").hidden = !kept || busy;
  if (!kept) return;
  const names = playerNames(new Game(details(kept)), config.opponents.find((o) => o.id === kept.opponentId));
  byId("aside-text").textContent = kept.opponentId === TWO_PLAYERS
    ? "Your last game for two people is not finished."
    : `Your last game against ${kept.opponentId === FRIEND ? "a friend" : names[3 - kept.human]} is not finished.`;
}

function drawOverlayNotes(names, over) {
  const shown = overlayValues !== null && !over;
  byId("meter-block").hidden = !shown;
  if (shown) {
    const { share, text } = opinion(overlayValues, game.position.toMove, names);
    byId("meter-text").textContent = text;
    byId("meter-fill").style.width = `${Math.round(share * 100)}%`;
  }
  const notes = [];
  if (byId("show-values").checked && !game.isFriend) notes.push("The network rates every cell for the player to move: 100 is its favourite, 0 its least favourite.");
  if (byId("show-threats").checked) notes.push("Solid outline: completes four in a row now. Dashed outline: the other side would.");
  byId("overlay-note").textContent = notes.join(" ");
  byId("overlay-note").hidden = notes.length === 0;
}

/** Refresh the network overlay for the current position, if it is switched on. */
async function refreshValues() {
  overlayValues = null;
  if (!byId("show-values").checked || game.result.over || game.isFriend) return;
  const mine = turn;
  const values = await ask("values", { moves: game.moves, model: analystModel() });
  if (mine !== turn) return;
  overlayValues = values;
  draw();
}

/** Everything that follows a change of position: draw, record, AI reply. */
async function advance() {
  const mine = ++turn;
  hintCell = null;
  thinking = !replay && !game.result.over && !game.humanToMove && !game.isFriend;
  if (!replay) rememberGame();
  overlayValues = null;
  draw();
  try {
    if (!thinking) return await refreshValues();
    const [cell] = await Promise.all([ask("move", { moves: game.moves, opponent: opponentOf(game) }), pause(MIN_THINK_MS)]);
    if (mine === turn) makeMove(cell);
  } catch (err) {
    if (mine !== turn) return;
    thinking = false;
    draw();
    fail(err);
  }
}

/** Put the unfinished game aside when another takes its place. Input: next - the new game. */
function keepOldGame(next) {
  const fragment = loadGame(store); // always the latest unfinished game, also while looking at a shared one
  const saved = knownGame(fragment);
  if (!saved) return;
  const old = new Game(details(saved));
  if (old.started && !next.continues(old)) saveAside(store, fragment);
}

/** Go back to the game that was put aside; the present one takes its place there. */
function bringBack() {
  const back = new Game(adopt(knownGame(loadAside(store))));
  saveAside(store, "");
  keepOldGame(back);
  clearChildren(byId("page-banner"));
  closeReview();
  replay = null;
  game = back;
  advance();
}

/** Keep an unfinished game for the next visit. */
function rememberGame() {
  const unfinished = game.moves.length > 0 && !game.result.over;
  const { mode, human, moves } = game;
  saveGame(store, unfinished ? encodeGame({ mode, human, moves, opponentId: game.opponentId ?? TWO_PLAYERS }) : "");
}

function makeMove(cell) {
  if (!byId("welcome").hidden) closeWelcome(); // playing is an answer too
  game.place(cell);
  game.sent = false;
  if (game.humanResult && !game.isFriend && !game.recorded) {
    game.recorded = true; // undoing the end and replaying it does not count twice
    addResult(store, game.opponentId, game.humanResult);
  }
  const ended = game.result.over ? game.humanResult ?? (game.result.winner ? "won" : "drew") : null;
  playSound(ended ?? (game.gains.some((gain) => gain.cell === cell) ? "score" : "move"));
  advance();
}

/** The welcome is on the page from the start; css/game.css hides it from anyone look-boot.js has seen before. */
function closeWelcome() {
  saveSeen(store);
  byId("welcome").hidden = true;
}

/** Close the review when the visitor moves on to another game. */
function closeReview() {
  byId("review").hidden = true;
  clearChildren(byId("review"));
}

/** Ask for the costliest moves of the game that just ended, and list them. */
async function showReview() {
  const finished = game;
  const button = byId("review-game");
  button.disabled = true;
  try {
    const findings = await ask("review", { moves: finished.moves, mode: finished.mode, human: finished.human });
    if (game !== finished) return;
    drawReview(byId("review"), findings, finished.humanResult === "won", (finding) => openFinding(finished, finding));
    byId("review").hidden = false;
  } catch (err) {
    fail(err);
  } finally {
    button.disabled = false;
  }
}

/** Show the position before a costly move, with the better move marked. */
function openFinding({ mode, opponentId, human, moves }, { index, played, better }) {
  replay = { mode, opponentId, human, moves };
  showReplay(index);
  hintCell = better;
  hintNote = `You played ${cellName(played)}. ${cellName(better)} is marked.${opponentId === FRIEND ? "" : " Play from here to try it."}`;
  draw();
  byId("board").scrollIntoView({ block: "nearest" });
}

function startGame() {
  clearChildren(byId("page-banner"));
  closeReview();
  replay = null;
  if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
  const opponentId = byId("opponent").value;
  const setup = { mode: byId("mode").value, opponentId, side: byId("side").value };
  saveSetup(store, setup);
  const next = new Game(details({ mode: setup.mode, human: Number(setup.side), opponentId, moves: [] }));
  keepOldGame(next);
  game = next;
  advance();
}

function playNext() {
  byId("opponent").value = nextOpponent().id;
  describeSetup();
  startGame();
}

/** Finish with this opponent and go to the choices. */
function changeOpponent() {
  startGame();
  byId("opponent").focus();
}

async function showHint() {
  const mine = turn;
  try {
    const cell = await ask("move", { moves: game.moves, opponent: config.modes[game.mode].hint });
    if (mine !== turn) return;
    hintCell = cell;
    draw();
  } catch (err) {
    fail(err);
  }
}

async function sendToFriend() {
  const link = friendLink(window.location.href, game);
  const how = await sendLink(link, navigator, window.matchMedia("(pointer: coarse)").matches);
  if (how === "cancelled") return;
  if (how !== "blocked") game.sent = true;
  draw();
  if (how === "copied") showBanner(byId("page-banner"), "Link copied. Paste it into a message to your friend.", "info");
  if (how === "blocked") showBanner(byId("page-banner"), `Send this link to your friend: ${link}`, "info");
}

async function copyLink() {
  const url = new URL(window.location.href);
  url.hash = encodeGame({ mode: game.mode, opponentId: game.opponentId ?? TWO_PLAYERS, human: game.human, moves: game.moves });
  try {
    await navigator.clipboard.writeText(url.href);
    showBanner(byId("page-banner"), "Link copied. Anyone who opens it can step through this game.", "info");
  } catch {
    showBanner(byId("page-banner"), `Copy this link: ${url.href}`, "info");
  }
}

function fillOpponents(mode, chosen) {
  const options = config.opponents.filter((o) => o.mode === mode)
    .map((o) => new Option(o.label, o.id)).concat(PEOPLE.map((o) => new Option(o.label, o.id)));
  byId("opponent").replaceChildren(...options);
  if (options.some((option) => option.value === chosen)) byId("opponent").value = chosen;
  describeSetup();
}

function describeSetup() {
  const mode = byId("mode").value;
  const chosen = byId("opponent").value;
  const opponent = [...config.opponents, ...PEOPLE].find((o) => o.id === chosen);
  byId("mode-summary").textContent = config.modes[mode].summary;
  byId("opponent-note").textContent = opponent.note;
  byId("side").disabled = chosen === TWO_PLAYERS;
}

function showReplay(step) {
  replay.step = Math.max(0, Math.min(replay.moves.length, step));
  game = new Game({ ...replay, moves: replay.moves.slice(0, replay.step) });
  byId("step-first").disabled = byId("step-back").disabled = replay.step === 0;
  byId("step-next").disabled = byId("step-last").disabled = replay.step === replay.moves.length;
  advance();
}

/** Read a link fragment. Output: the game, or null when damaged or against an unknown opponent. */
function knownGame(fragment) {
  const found = decodeGame(fragment);
  const known = found && (PEOPLE.some((o) => o.id === found.opponentId)
    || config.opponents.some((o) => o.id === found.opponentId && o.mode === found.mode));
  return known ? found : null;
}

/** What new Game() needs, from a game as it is written in links and storage. */
const details = (found) => ({ ...found, opponentId: found.opponentId === TWO_PLAYERS ? null : found.opponentId });

/** Set the choices to match a game. Output: the game's details, ready for new Game(). */
function adopt(found) {
  byId("mode").value = found.mode;
  fillOpponents(found.mode, found.opponentId);
  byId("side").value = String(found.human);
  return details(found);
}

/** Bring back the game that was open when the page was closed. Output: false when there is none. */
function resumeGame() {
  const saved = knownGame(loadGame(store));
  if (!saved?.moves.length) return false;
  game = new Game(adopt(saved));
  advance();
  showBanner(byId("page-banner"), "Your last game is back where you left it. Press New game to start again.", "info");
  return true;
}

/** Open the game in the address bar. Output: false when there is none that works. */
function openSharedGame() {
  if (!window.location.hash) return false;
  const shared = knownGame(window.location.hash);
  if (!shared) {
    showBanner(byId("page-banner"), "This game link is incomplete or damaged. Ask for it to be sent again.");
    return false;
  }
  closeReview();
  const opened = adopt(shared);
  if (shared.opponentId === FRIEND) {
    // A reload must bring back the saved game, not this older position.
    window.history.replaceState(null, "", window.location.pathname);
    replay = null;
    const next = new Game(opened);
    keepOldGame(next);
    game = next;
    advance();
    showBanner(byId("page-banner"), welcomeText(game), "info");
    return true;
  }
  replay = opened;
  showReplay(shared.moves.length);
  return true;
}

function bindControls() {
  byId("mode").addEventListener("change", () => { fillOpponents(byId("mode").value); startGame(); });
  byId("opponent").addEventListener("change", () => { describeSetup(); startGame(); });
  byId("side").addEventListener("change", startGame);
  byId("new-game").addEventListener("click", startGame);
  byId("next-opponent").addEventListener("click", playNext);
  byId("change-opponent").addEventListener("click", changeOpponent);
  byId("bring-back").addEventListener("click", bringBack);
  byId("undo").addEventListener("click", () => { game.undo(); advance(); });
  byId("hint").addEventListener("click", showHint);
  byId("share").addEventListener("click", copyLink);
  byId("send").addEventListener("click", sendToFriend);
  byId("review-game").addEventListener("click", showReview);
  byId("show-threats").addEventListener("change", draw);
  byId("show-values").addEventListener("change", () => { draw(); refreshValues().then(draw).catch(fail); });
  byId("step-first").addEventListener("click", () => showReplay(0));
  byId("step-back").addEventListener("click", () => showReplay(replay.step - 1));
  byId("step-next").addEventListener("click", () => showReplay(replay.step + 1));
  byId("step-last").addEventListener("click", () => showReplay(replay.moves.length));
  byId("replay-new").addEventListener("click", startGame);
  byId("play-from-here").addEventListener("click", () => {
    keepOldGame(game);
    replay = null;
    closeReview();
    game.recorded = true; // a second try from a known position is practice, not a result
    window.history.replaceState(null, "", window.location.pathname);
    advance();
  });
  // A damaged link must not end the game that is open.
  window.addEventListener("hashchange", () => { if (!openSharedGame() && replay) startGame(); });
}

async function main() {
  setUpInstall(byId("install"));
  try {
    config = await apiCall("data/opponents.json");
  } catch (err) {
    byId("status").textContent = "The game could not load.";
    showBanner(byId("page-banner"), `The list of opponents did not load (${err.message}). Reload the page to try again.`);
    return;
  }
  view = new BoardView(byId("board"), makeMove);
  byId("mode").replaceChildren(...[MODE_POINTS, MODE_FOUR].map((mode) => new Option(config.modes[mode].label, mode)));
  const saved = loadSetup(store);
  if (saved.mode in config.modes) byId("mode").value = saved.mode;
  fillOpponents(byId("mode").value, saved.opponentId);
  byId("side").value = saved.side === "2" ? "2" : String(PLAYER_1);
  bindControls();
  byId("tools").open = window.matchMedia("(min-width: 961px)").matches; // on a phone they would push the page down
  byId("no-welcome").addEventListener("click", closeWelcome);
  controlsReady();
  if (openSharedGame()) return;
  const problem = byId("page-banner").textContent;
  if (!resumeGame()) startGame();
  if (problem) showBanner(byId("page-banner"), problem);
}

main();
