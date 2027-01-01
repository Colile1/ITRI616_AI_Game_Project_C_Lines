// File: offline.test.mjs
// Purpose: Check that everything the game needs is saved for offline play, and
//          that the right copy is served when the connection is good or gone.
// Author: Colile

import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const web = new URL("../../web/", import.meta.url);
const BASE = "https://example.test/game/";
const NOT_SAVED = ["404.html", "sw.js", "images/preview.png", "sitemap.xml"]; // not needed to play

/** Load sw.js with a stand-in network and caches. Inputs: network; release; stores - caches left by an earlier release. */
function loadWorker(network, release = "dev", stores = new Map()) {
  const deleted = [];
  const key = (request) => new URL(request.url ?? request, BASE).href;
  const open = (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const saved = stores.get(name);
    return {
      put: async (request, response) => { saved.set(key(request), response); },
      match: async (request) => saved.get(key(request))?.clone(),
      add: async (path) => { saved.set(key(path), await network(key(path))); },
    };
  };
  const handlers = {};
  const context = vm.createContext({
    URL, Response, setTimeout: (fn, ms, value) => setTimeout(fn, 5, value),
    Request: class { constructor(path) { this.url = key(path); } },
    fetch: (request) => network(key(request).split("?")[0]),
    caches: {
      open: async (name) => open(name), match: async (request, { cacheName }) => open(cacheName).match(request),
      keys: async () => ["c-lines-v1", "c-lines-old", "c-lines-networks", `c-lines-${release}`, "pipeline-lab-v1"],
      delete: async (name) => deleted.push(name),
    },
    self: {
      location: new URL(BASE), skipWaiting() {}, clients: { claim() {} },
      addEventListener: (name, handler) => { handlers[name] = handler; },
    },
  });
  const code = readFileSync(new URL("sw.js", web), "utf8");
  assert.match(code, /const RELEASE = "dev";/, "publishing looks for these words");
  vm.runInContext(code.replace('RELEASE = "dev"', `RELEASE = "${release}"`), context);
  const send = async (name, details = {}) => {
    let result;
    const keep = (promise) => { result = promise; };
    handlers[name]({ waitUntil: keep, respondWith: keep, ...details });
    return result;
  };
  const get = (path, method = "GET") => send("fetch", { request: { url: new URL(path, BASE).href, method } });
  const saved = (name = `c-lines-${release}`) => stores.get(name) ?? new Map();
  return { stores, saved, deleted, send, get };
}

const siteFile = async (url) => {
  const path = url.slice(BASE.length) || "index.html";
  return new Response(readFileSync(new URL(path, web)));
};
const offline = async () => { throw new TypeError("Failed to fetch"); };

test("every file the game uses is saved on the first visit", async () => {
  const { saved, send } = loadWorker(siteFile);
  await send("install");
  const files = readdirSync(web, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => `${entry.parentPath}/${entry.name}`.replaceAll("\\", "/").split("/web/").at(-1).replace(/^\/+/, ""))
    .filter((file) => !file.startsWith("models/") && !NOT_SAVED.includes(file));
  assert.ok(files.length > 25);
  assert.deepEqual(files.filter((file) => !saved().has(BASE + file)), []);
});

test("while developing, the newest page is served and saved", async () => {
  let version = "old";
  const { get } = loadWorker(async () => {
    if (version === "gone") return offline();
    return new Response(version);
  });
  assert.equal(await (await get("index.html")).text(), "old");
  version = "new";
  assert.equal(await (await get("index.html")).text(), "new");
  version = "gone";
  assert.equal(await (await get("index.html")).text(), "new");
});

test("a visitor never gets a mix of two releases", async () => {
  let online = "first";
  const network = async () => new Response(online);
  const first = loadWorker(network, "a");
  await first.send("install");
  online = "second";
  const read = async (worker, path) => (await worker.get(path)).text();
  assert.deepEqual([await read(first, "index.html"), await read(first, "js/play.js")], ["first", "first"]);
  const second = loadWorker(network, "b", first.stores);
  await second.send("install");
  assert.deepEqual([await read(second, "index.html"), await read(second, "js/play.js")], ["second", "second"]);
  assert.equal(await read(first, "index.html"), "first", "the old release stays whole until it is replaced");
});

test("half a release is refused", async () => {
  const { send } = loadWorker(async (url) => new Response("", { status: url.endsWith("play.js") ? 503 : 200 }), "a");
  await assert.rejects(send("install"), /play\.js: 503/);
});

test("a stalled connection falls back to the saved copy", async () => {
  let stalled = false;
  const { get } = loadWorker(() => (stalled ? new Promise(() => {}) : Promise.resolve(new Response("saved"))));
  await get("rules.html");
  stalled = true;
  assert.equal(await (await get("rules.html")).text(), "saved");
});

test("a network is downloaded once", async () => {
  let downloads = 0;
  const { get } = loadWorker(async () => { downloads += 1; return new Response("weights"); });
  await get("models/a.bin");
  await get("models/a.bin");
  assert.equal(downloads, 1);
});

test("failed answers are not saved, and other sites are left alone", async () => {
  const { saved, deleted, send, get } = loadWorker(async () => new Response("no", { status: 500 }));
  assert.equal((await get("index.html")).status, 500);
  assert.equal(saved().size, 0);
  assert.equal(await get("https://elsewhere.test/x.js"), undefined);
  assert.equal(await get("index.html", "POST"), undefined);
  await send("activate");
  assert.deepEqual(deleted, ["c-lines-v1", "c-lines-old"]);
});

test("installing saves every opponent's network", async () => {
  const { saved, send } = loadWorker(siteFile);
  await send("message", { data: "save-networks" });
  const expected = readdirSync(new URL("models/", web)).map((name) => `${BASE}models/${name}`);
  assert.deepEqual([...saved("c-lines-networks").keys()].sort(), expected.sort());
});
