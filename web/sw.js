// File: sw.js
// Purpose: Keep the game playable without a connection. Pages, code and data
//          come from the network when it answers and from the saved copy when it
//          does not. Networks never change under the same name, so a saved one
//          is always used first.
// Author: Colile

const CACHE = "c-lines-v1"; // the prefix matters: other sites share this origin
const NETWORK_WAIT_MS = 4000; // a stalled connection counts as no connection

const SHELL = [
  "./", "index.html", "about.html", "learn.html", "learned.html", "privacy.html", "progress.html", "puzzle.html", "rules.html", "manifest.webmanifest",
  "css/looks.css", "css/theme.css", "css/game.css",
  "data/opponents.json", "data/ladder.json", "data/puzzles.json", "data/training.json", "data/version.json",
  "images/icon-180.png", "images/icon-192.png", "images/icon-512.png", "images/icon-maskable.png",
  "images/marble.svg", "images/wood.svg",
  "js/common.js", "js/look-boot.js", "js/charts.js", "js/play.js", "js/about-page.js", "js/learn-page.js", "js/learned.js", "js/progress-page.js", "js/puzzle-page.js", "js/rules-page.js",
  "js/engine/board.js", "js/engine/lines.js", "js/engine/rules.js",
  "js/ai/encoding.js", "js/ai/greedy.js", "js/ai/network.js", "js/ai/opponents.js",
  "js/ai/planner.js", "js/ai/review.js", "js/ai/search.js", "js/ai/solver.js", "js/ai/worker.js",
  "js/ui/ai-client.js", "js/ui/board-view.js", "js/ui/friend.js", "js/ui/game.js", "js/ui/install.js",
  "js/ui/lesson.js", "js/ui/line-chart.js", "js/ui/look-panel.js", "js/ui/looks.js", "js/ui/panel.js", "js/ui/puzzle.js", "js/ui/qr.js", "js/ui/review-list.js", "js/ui/share.js", "js/ui/sound.js", "js/ui/storage.js", "js/ui/transfer.js",
];

const isNetworkFile = (url) => new URL(url).pathname.endsWith(".bin");

/** Fetch and save a good answer. Input: request. Output: promise of the response. */
async function fetchAndSave(request) {
  const response = await fetch(request);
  if (response.ok) {
    const copy = response.clone();
    // A full disk must not break the page, so a failed save is only a missed one.
    await caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
  }
  return response;
}

/** Answer a request, saved copy first for networks and last for everything else. */
async function answer(request) {
  const saved = await caches.match(request, { cacheName: CACHE, ignoreSearch: true });
  if (saved && isNetworkFile(request.url)) return saved;
  const live = fetchAndSave(request);
  if (!saved) return live;
  const giveUp = new Promise((resolve) => { setTimeout(resolve, NETWORK_WAIT_MS, saved); });
  return Promise.race([live.catch(() => saved), giveUp]);
}

/** Save every opponent's network, for people who installed the game. */
async function saveNetworks() {
  const cache = await caches.open(CACHE);
  const config = await (await answer(new Request("data/opponents.json"))).json();
  const models = [...config.opponents.map((o) => o.model), ...Object.values(config.modes).map((m) => m.analyst)];
  for (const model of new Set(models.filter(Boolean))) {
    const path = `models/${model}.bin`;
    if (!await cache.match(path)) await cache.add(path);
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((names) => Promise.all(
    names.filter((name) => name.startsWith("c-lines-") && name !== CACHE).map((name) => caches.delete(name)),
  )).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(answer(request));
});

self.addEventListener("message", (event) => {
  if (event.data === "save-networks") event.waitUntil(saveNetworks().catch(() => {})); // retried on the next visit
});
