// File: ladder.mjs
// Purpose: Play opponents against fixed baselines and record how strong each
//          one really is. Both sides start half of the games.
// Author: Colile
//
// Usage: node scripts/ladder.mjs [--games 100] [--models DIR] [--opponents FILE] [--out FILE] [--threads N] [--only ID]

import { readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { newPosition, play } from "../web/js/engine/board.js";
import { outcome } from "../web/js/engine/rules.js";
import { parseModel } from "../web/js/ai/network.js";
import { chooseMove } from "../web/js/ai/opponents.js";

const HERE = fileURLToPath(import.meta.url);
const Z = 1.96; // 95% confidence
const DEFAULT_THREADS = Math.max(1, Math.floor(availableParallelism() / 3)); // leave the computer usable

/** Seeded random numbers (mulberry32), so a rerun gives the same table. */
function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Read a model file from disk. */
function readModel(dir, id) {
  const bytes = readFileSync(`${dir}/${id}.bin`);
  return parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
}

/** Play one game. Output: 1 when players[0] wins, 0.5 for a draw, else 0. */
function playGame(players, models, mode, firstStarts, random) {
  const seats = firstStarts ? [0, 1] : [1, 0];
  let position = newPosition();
  for (;;) {
    const { over, winner } = outcome(position, mode);
    if (over) return winner === null ? 0.5 : seats[winner - 1] === 0 ? 1 : 0;
    const seat = seats[position.toMove - 1];
    position = play(position, chooseMove(position, players[seat], models[seat], random));
  }
}

/** Play a batch inside a worker. Output: total points for the first player. */
function playBatch({ players, mode, seeds, modelsDir }) {
  const models = players.map((p) => (p.model ? readModel(modelsDir, p.model) : null));
  return seeds.reduce((sum, seed) =>
    sum + playGame(players, models, mode, seed % 2 === 0, seededRandom(seed)), 0);
}

/** Wilson 95% interval for a win rate. */
function interval(rate, n) {
  const centre = (rate + Z * Z / (2 * n)) / (1 + Z * Z / n);
  const half = Z * Math.sqrt(rate * (1 - rate) / n + Z * Z / (4 * n * n)) / (1 + Z * Z / n);
  return [centre - half, centre + half].map((v) => Math.min(1, Math.max(0, v)));
}

/** Run jobs over a pool of threads. Output: results in job order. */
async function runPool(jobs, threads) {
  const results = new Array(jobs.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(threads, jobs.length) }, async () => {
    while (next < jobs.length) {
      const n = next++;
      results[n] = await new Promise((resolve, reject) => {
        new Worker(HERE, { workerData: jobs[n] }).on("message", resolve).on("error", reject);
      });
    }
  }));
  return results;
}

/** Read "--name value" pairs from the command line. */
function readOptions(argv) {
  const options = { games: 100, models: "web/models", opponents: "web/data/opponents.json", out: null, only: null, threads: DEFAULT_THREADS };
  for (let n = 0; n < argv.length; n += 2) options[argv[n].replace(/^--/, "")] = argv[n + 1];
  return { ...options, games: Number(options.games), threads: Number(options.threads) };
}

/** Measure every opponent against the baselines of its mode. */
async function main() {
  const options = readOptions(process.argv.slice(2));
  const { opponents, baselines } = JSON.parse(readFileSync(options.opponents, "utf8"));
  const batch = 10;
  const jobs = [];
  for (const [mode, rivals] of Object.entries(baselines)) {
    for (const opponent of opponents.filter((o) => o.mode === mode && (!options.only || o.id === options.only))) {
      for (const rival of rivals) {
        for (let from = 0; from < options.games; from += batch) {
          const seeds = Array.from({ length: Math.min(batch, options.games - from) }, (_, k) => from + k);
          jobs.push({ players: [opponent, rival], mode, seeds, modelsDir: options.models });
        }
      }
    }
  }
  const points = await runPool(jobs, options.threads);
  const table = {};
  jobs.forEach(({ players: [opponent, rival] }, n) => {
    table[opponent.id] ??= {};
    table[opponent.id][rival.id] = (table[opponent.id][rival.id] ?? 0) + points[n];
  });
  for (const [id, row] of Object.entries(table)) {
    for (const rival of Object.keys(row)) {
      const rate = row[rival] / options.games;
      row[rival] = { rate, range: interval(rate, options.games).map((v) => Number(v.toFixed(3))) };
    }
    console.log(id.padEnd(24), Object.entries(row).map(([k, v]) => `${k}: ${(100 * v.rate).toFixed(0)}%`).join("  "));
  }
  if (options.out) writeFileSync(options.out, `${JSON.stringify({ games: options.games, results: table }, null, 1)}\n`);
}

if (isMainThread) await main();
else parentPort.postMessage(playBatch(workerData));
