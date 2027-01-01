// File: serve.mjs
// Purpose: Serve web/ on this computer, for trying it out and for the browser tests.
// Author: Colile
//
// Usage: node scripts/serve.mjs [PORT]
//        RELEASE=name makes the offline copy behave as it does when published.

import { createReadStream, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { Readable } from "node:stream";
import { createGzip } from "node:zlib";

const ROOT = normalize(fileURLToPath(new URL("../web", import.meta.url)));
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".xml": "application/xml",
  ".webmanifest": "application/manifest+json", ".bin": "application/octet-stream",
};

/** The file a request asks for, or null when there is none inside web/. */
function fileFor(url) {
  let path;
  try {
    path = join(ROOT, decodeURIComponent(new URL(url, "http://localhost").pathname));
  } catch {
    return null;
  }
  if (path !== ROOT && !path.startsWith(ROOT + sep)) return null;
  const found = statSync(path, { throwIfNoEntry: false });
  if (!found) return null;
  return found.isDirectory() ? fileFor(`${new URL(url, "http://localhost").pathname.replace(/\/$/, "")}/index.html`) : path;
}

/** The contents of a file, with the release written into sw.js as publishing does. */
function contentsOf(file) {
  if (!process.env.RELEASE || file !== join(ROOT, "sw.js")) return createReadStream(file);
  return Readable.from([readFileSync(file, "utf8").replace('RELEASE = "dev"', `RELEASE = "${process.env.RELEASE}"`)]);
}

const port = Number(process.argv[2] ?? 8000);
createServer((request, response) => {
  const file = fileFor(request.url);
  const sent = file ?? join(ROOT, "404.html"); // the same page GitHub shows
  const type = TYPES[extname(sent)] ?? "application/octet-stream";
  // Text is sent compressed, as GitHub does, so that speed tests are fair.
  const packed = /gzip/.test(request.headers["accept-encoding"] ?? "") && /text|json|xml/.test(type);
  response.writeHead(file ? 200 : 404, { "Content-Type": type, "Cache-Control": "no-cache", ...(packed ? { "Content-Encoding": "gzip" } : {}) });
  const body = contentsOf(sent);
  (packed ? body.pipe(createGzip()) : body).pipe(response);
}).listen(port, "127.0.0.1", () => console.log(`C_lines is at http://localhost:${port}`));
