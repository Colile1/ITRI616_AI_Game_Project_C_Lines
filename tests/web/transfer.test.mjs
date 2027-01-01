// File: transfer.test.mjs
// Purpose: Check that progress survives a trip through a link, and that adding
//          it is safe to repeat and to do in any order.
// Author: Colile

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { makeQr } from "../../web/js/ui/qr.js";
import { addResult, deleteAll, loadAside, loadGame, loadLook, loadPuzzles, loadRecord, saveGame, saveLook, savePuzzle } from "../../web/js/ui/storage.js";
import { addProgress, isProgress, packProgress, readProgress, totals } from "../../web/js/ui/transfer.js";

function memory() {
  const data = {};
  return { data, getItem: (key) => data[key] ?? null, setItem: (key, value) => { data[key] = value; }, removeItem: (key) => { delete data[key]; } };
}

/** A device with some history. Input: results per opponent as text, such as "wwl". */
function device(games, puzzles = {}) {
  const store = memory();
  const words = { w: "won", l: "lost", d: "drew" };
  for (const [id, results] of Object.entries(games)) for (const one of results) addResult(store, id, words[one]);
  for (const [number, result] of Object.entries(puzzles)) savePuzzle(store, number, result);
  return store;
}
const DAY = { tries: 1, helped: false, onTime: true };
const LATE = { tries: 3, helped: true, onTime: false };
const moveTo = (from, to) => addProgress(to, readProgress(`#${packProgress(from)}`));
const progressOf = (store) => ({ record: loadRecord(store), puzzles: loadPuzzles(store) });

test("everything arrives on an empty device", () => {
  const from = device({ "points-1": "wwld", "four-3": "l" }, { 1: DAY, 4: LATE });
  saveLook(from, { board: "wood", pieces: "glass", page: "dark" });
  saveGame(from, "g=f.1.four-1.AB.z");
  const to = memory();
  assert.equal(moveTo(from, to), true);
  assert.deepEqual(progressOf(to), progressOf(from));
  assert.deepEqual(loadLook(to), loadLook(from));
  assert.equal(loadGame(to), "g=f.1.four-1.AB.z");
  assert.deepEqual(totals(progressOf(to)), { games: 5, won: 2, solved: 1 });
});

test("adding twice counts nothing twice, and the order does not matter", () => {
  const make = () => [device({ "points-1": "www", "points-2": "l" }, { 1: LATE, 2: DAY }), device({ "points-1": "wl", "points-3": "d" }, { 1: DAY })];
  const [a, b] = make(), [c, d] = make();
  moveTo(a, b);
  const once = progressOf(b);
  moveTo(a, b);
  assert.deepEqual(progressOf(b), once);
  moveTo(d, c);
  assert.deepEqual(progressOf(c), once);
  assert.deepEqual(once.record["points-1"], { won: 3, lost: 0, drew: 0 }, "the longer record, not the sum");
  assert.deepEqual(once.puzzles[1], DAY, "the better result");
});

test("nothing on the device is replaced by less", () => {
  const to = device({ "points-1": "wwww" }, { 1: DAY });
  saveLook(to, { board: "green", pieces: "green", page: "light" });
  saveGame(to, "g=f.1.four-1.AB.z");
  const from = device({ "points-1": "l" }, { 1: LATE });
  saveLook(from, { board: "wood", pieces: "wood", page: "warm" });
  saveGame(from, "g=p.1.points-1.CD.z");
  moveTo(from, to);
  assert.equal(loadRecord(to)["points-1"].won, 4);
  assert.deepEqual(loadPuzzles(to)[1], DAY);
  assert.equal(loadLook(to).board, "green");
  assert.equal(loadGame(to), "g=f.1.four-1.AB.z");
  assert.equal(loadAside(to), "g=p.1.points-1.CD.z", "the second game waits beside the first");
});

test("a cut, changed or hostile link is refused", () => {
  const link = packProgress(device({ "points-1": "wl" }, { 1: DAY }));
  assert.ok(readProgress(link));
  for (let n = 1; n < link.length; n++) assert.equal(readProgress(link.slice(0, -n)), null);
  assert.equal(readProgress(link.replace("points-1.1", "points-1.9")), null);
  for (const bad of ["", "#", "#p=1", "#g=p.1.points-1.AB.z", "#p=2&r=&z=&l=&g=&c=AAAA"]) assert.equal(readProgress(bad), null);
  assert.equal(isProgress("#p=1&r="), true, "a damaged link is still recognised, so it can be explained");
  assert.equal(isProgress("#12"), false);
});

test("strange saved data does not end up in a link", () => {
  const store = memory();
  store.data["c-lines.record"] = '{"__proto__":{"won":1,"lost":0,"drew":0},"points-1":{"won":-1,"lost":0,"drew":0},"points-2":{"won":"<b>","lost":0,"drew":0},"points-3":{"won":2,"lost":0,"drew":0}}';
  store.data["c-lines.puzzles"] = '{"0":{},"x":{},"99999":{},"2":null,"3":{"tries":1}}';
  const { record, puzzles } = readProgress(packProgress(store));
  assert.deepEqual(record, { "points-3": { won: 2, lost: 0, drew: 0 } });
  assert.deepEqual(Object.keys(puzzles), ["3"]);
});

test("a year of puzzles and every opponent fit in one QR code", () => {
  const games = Object.fromEntries(["points-1", "points-2", "points-3", "points-4", "points-5", "points-6", "four-1", "four-2", "four-3"].map((id) => [id, "w"]));
  const store = device(games, Object.fromEntries(Array.from({ length: 365 }, (_, n) => [n + 1, DAY])));
  for (const line of Object.values(JSON.parse(store.data["c-lines.record"]))) line.won = 1234;
  saveGame(store, `g=p.1.points-5.${"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"}.z`);
  const link = `https://colile1.github.io/c-lines/progress.html#${packProgress(store)}`;
  assert.ok(makeQr(link), `${link.length} characters`);
});

test("the QR code is the one that outside readers decoded", () => {
  // Checked on 1 January 2027 against segno 1.6.6 and zxing-cpp 3.2.3, all 25 sizes.
  const text = (length) => "abcdefghij".repeat(128).slice(0, length);
  const drawing = [17, 192, 644, 1273].map((length) => makeQr(text(length)).map((row) => row.map(Number).join("")).join("\n")).join("\n\n");
  assert.equal(createHash("sha256").update(drawing).digest("hex"), "3f82d7bac28b70f69147979afb8e468c3d31bd3659eff59e9bfb7e6f65e5f71f");
  assert.equal(makeQr(text(1274)), null);
});

test("deleting forgets this site only", () => {
  const store = device({ "points-1": "w" }, { 1: DAY });
  store.data["another-site"] = "kept";
  deleteAll(store);
  assert.deepEqual(Object.keys(store.data), ["another-site"]);
});
