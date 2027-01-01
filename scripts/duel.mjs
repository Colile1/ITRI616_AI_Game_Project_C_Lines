// File: duel.mjs
// Purpose: Play two points players against each other from shared random
//          starting positions. Every start is played twice, with sides swapped.
// Author: Colile
//
// Usage: node scripts/duel.mjs PLAYER RIVAL [--starts 50] [--from 0] [--threads 4]

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { MODE_POINTS, emptyCells, newPosition, play } from "../web/js/engine/board.js";
import { outcome } from "../web/js/engine/rules.js";
import { parseModel } from "../web/js/ai/network.js";
import { pickOne } from "../web/js/ai/greedy.js";
import { PLAYERS } from "./guided.mjs";
import { seededRandom } from "./seeded-random.mjs";

const HERE = fileURLToPath(import.meta.url);
const MODEL = fileURLToPath(new URL("../web/models/run_pts_006-best.bin", import.meta.url));
const OPENING_MOVES = 4;
const Z = 1.96; // 95% confidence

/** Play on from a position. Output: 1 when players[0] wins, 0.5 for a draw, else 0. */
function finish(position, players, seats, model, random) {
  for (;;) {
    const { over, winner } = outcome(position, MODE_POINTS);
    if (over) return winner === null ? 0.5 : seats[winner - 1] === 0 ? 1 : 0;
    position = play(position, PLAYERS[players[seats[position.toMove - 1]]](position, model, random));
  }
}

/** Play one start from both sides. Output: the first player's average result. */
function playStart(seed, players, model) {
  const random = seededRandom(seed);
  let start = newPosition();
  for (let n = 0; n < OPENING_MOVES; n++) start = play(start, pickOne(emptyCells(start.grid), random));
  const results = [[0, 1], [1, 0]].map((seats) => finish(start, players, seats, model, seededRandom(seed)));
  return (results[0] + results[1]) / 2;
}

/** Average of the pairs and its 95% range. */
function summary(pairs) {
  const mean = pairs.reduce((a, b) => a + b, 0) / pairs.length;
  const spread = Math.sqrt(pairs.reduce((sum, x) => sum + (x - mean) ** 2, 0) / (pairs.length - 1) / pairs.length);
  return { mean, low: mean - Z * spread, high: mean + Z * spread };
}

/** Share the starts between threads and print the result. */
async function main() {
  const [player, rival, ...rest] = process.argv.slice(2);
  const options = { starts: 50, from: 0, threads: 4 };
  for (let n = 0; n < rest.length; n += 2) options[rest[n].replace(/^--/, "")] = Number(rest[n + 1]);
  for (const name of [player, rival]) if (!PLAYERS[name]) throw new Error(`Unknown player: ${name}`);
  const seeds = Array.from({ length: options.starts }, (_, n) => options.from + n);
  const parts = Array.from({ length: options.threads }, (_, t) => seeds.filter((_, n) => n % options.threads === t));
  const pairs = (await Promise.all(parts.filter((part) => part.length).map((part) => new Promise((resolve, reject) => {
    new Worker(HERE, { workerData: { seeds: part, players: [player, rival] } }).on("message", resolve).on("error", reject);
  })))).flat();
  const { mean, low, high } = summary(pairs);
  const percent = (x) => `${(100 * x).toFixed(1)}%`;
  console.log(`${player} against ${rival}: ${percent(mean)} (${percent(low)} to ${percent(high)}), ${2 * pairs.length} games`);
}

if (isMainThread) await main();
else {
  const bytes = readFileSync(MODEL);
  const model = parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  parentPort.postMessage(workerData.seeds.map((seed) => playStart(seed, workerData.players, model)));
}
