// File: play.js
// Purpose: Wire the Play page together: choices, game, AI and board.
// Author: Colile

import { MODE_FOUR, MODE_POINTS, PLAYER_1, cellName } from "./engine/board.js";
import { threats } from "./engine/lines.js";
import { startAi } from "./ui/ai-client.js";
import { BoardView } from "./ui/board-view.js";
import { Game } from "./ui/game.js";
import { drawPlayers, moveListText, opinion, playerNames, recordText, statusText } from "./ui/panel.js";
import { decodeGame, encodeGame } from "./ui/share.js";
import { addResult, loadRecord, loadSetup, openStore, saveSetup } from "./ui/storage.js";

const MIN_THINK_MS = 350; // a reply faster than this is easy to miss
const TWO_PLAYERS = "two-players";
const byId = (id) => document.getElementById(id);
const store = openStore();
const ask = startAi();
const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

let config, view, game;
let turn = 0;          // raised on every change, so late AI answers are ignored
let thinking = false;
let overlayValues = null;
let hintCell = null;
let replay = null;     // {moves, step} while watching a shared game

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
    marks: { last: game.moves.slice(-1), line: over ? game.winningLine : [], hint: hintCell === null ? [] : [hintCell], ...urgent },
  });
  byId("status").textContent = replay
    ? `Shared game, move ${replay.step} of ${replay.moves.length}. ${over ? statusText(game, names, false) : ""}`
    : hintCell !== null ? `Try ${cellName(hintCell)}.` : statusText(game, names, thinking);
  drawPlayers(byId("players"), game, names, game.mode === MODE_POINTS);
  byId("move-list").textContent = moveListText(game.moves);
  byId("undo").disabled = thinking || game.undoSize === 0;
  byId("hint").disabled = over || !game.humanToMove || thinking;
  byId("share").disabled = game.moves.length === 0;
  byId("game-controls").hidden = replay !== null;
  byId("replay-controls").hidden = replay === null;
  byId("record").textContent = recordText(loadRecord(store)[game.opponentId], names[game.ai]);
  drawOverlayNotes(names, over);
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
  if (byId("show-values").checked) notes.push("Each number is how good the network thinks that cell is for the player to move. Darker blue is better.");
  if (byId("show-threats").checked) notes.push("Green outline: completes four in a row now. Red outline: the other side would.");
  byId("overlay-note").textContent = notes.join(" ");
  byId("overlay-note").hidden = notes.length === 0;
}

/** Refresh the network overlay for the current position, if it is switched on. */
async function refreshValues() {
  overlayValues = null;
  if (!byId("show-values").checked || game.result.over) return;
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
  thinking = !replay && !game.result.over && !game.humanToMove;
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

function makeMove(cell) {
  game.place(cell);
  if (game.humanResult && !game.recorded) {
    game.recorded = true; // undoing the end and replaying it does not count twice
    addResult(store, game.opponentId, game.humanResult);
  }
  advance();
}

function startGame() {
  clearChildren(byId("page-banner"));
  replay = null;
  if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
  const opponentId = byId("opponent").value;
  const setup = { mode: byId("mode").value, opponentId, side: byId("side").value };
  saveSetup(store, setup);
  game = new Game({ mode: setup.mode, human: Number(setup.side), opponentId: opponentId === TWO_PLAYERS ? null : opponentId });
  advance();
}

async function showHint() {
  const mine = turn;
  const { hint, analyst } = config.modes[game.mode];
  try {
    const cell = await ask("move", { moves: game.moves, opponent: hint ?? { kind: "network", model: analyst, sure: true } });
    if (mine !== turn) return;
    hintCell = cell;
    draw();
  } catch (err) {
    fail(err);
  }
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
    .map((o) => new Option(o.label, o.id)).concat(new Option("Two people, one device", TWO_PLAYERS));
  byId("opponent").replaceChildren(...options);
  if (options.some((option) => option.value === chosen)) byId("opponent").value = chosen;
  describeSetup();
}

function describeSetup() {
  const mode = byId("mode").value;
  const opponent = config.opponents.find((o) => o.id === byId("opponent").value);
  byId("mode-summary").textContent = config.modes[mode].summary;
  byId("opponent-note").textContent = opponent?.note ?? "Take turns on the same screen.";
  byId("side").disabled = !opponent;
}

function showReplay(step) {
  replay.step = Math.max(0, Math.min(replay.moves.length, step));
  game = new Game({ ...replay, moves: replay.moves.slice(0, replay.step) });
  byId("step-first").disabled = byId("step-back").disabled = replay.step === 0;
  byId("step-next").disabled = byId("step-last").disabled = replay.step === replay.moves.length;
  advance();
}

/** Open the game in the address bar. Output: false when there is none. */
function openSharedGame() {
  if (!window.location.hash) return false;
  const shared = decodeGame(window.location.hash);
  const known = shared && (shared.opponentId === TWO_PLAYERS || config.opponents.some((o) => o.id === shared.opponentId && o.mode === shared.mode));
  if (!known) {
    showBanner(byId("page-banner"), "This game link is incomplete or damaged, so a new game was started instead.");
    return false;
  }
  byId("mode").value = shared.mode;
  fillOpponents(shared.mode, shared.opponentId);
  byId("side").value = String(shared.human);
  replay = { ...shared, opponentId: shared.opponentId === TWO_PLAYERS ? null : shared.opponentId };
  showReplay(shared.moves.length);
  return true;
}

function bindControls() {
  byId("mode").addEventListener("change", () => { fillOpponents(byId("mode").value); startGame(); });
  byId("opponent").addEventListener("change", () => { describeSetup(); startGame(); });
  byId("side").addEventListener("change", startGame);
  byId("new-game").addEventListener("click", startGame);
  byId("undo").addEventListener("click", () => { game.undo(); advance(); });
  byId("hint").addEventListener("click", showHint);
  byId("share").addEventListener("click", copyLink);
  byId("show-threats").addEventListener("change", draw);
  byId("show-values").addEventListener("change", () => { draw(); refreshValues().then(draw).catch(fail); });
  byId("step-first").addEventListener("click", () => showReplay(0));
  byId("step-back").addEventListener("click", () => showReplay(replay.step - 1));
  byId("step-next").addEventListener("click", () => showReplay(replay.step + 1));
  byId("step-last").addEventListener("click", () => showReplay(replay.moves.length));
  byId("play-from-here").addEventListener("click", () => {
    replay = null;
    window.history.replaceState(null, "", window.location.pathname);
    advance();
  });
  window.addEventListener("hashchange", () => { if (!openSharedGame()) startGame(); });
}

async function main() {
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
  if (!openSharedGame()) {
    const banner = byId("page-banner").textContent;
    startGame();
    if (banner) showBanner(byId("page-banner"), banner);
  }
}

main();
