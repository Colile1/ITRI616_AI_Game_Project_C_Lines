// File: pages.test.mjs
// Purpose: Keep every page complete and consistent: the same menu and footer,
//          a security rule, details for search engines, and links that work.
// Author: Colile

import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { POINTS_FOR_LENGTH } from "../../web/js/engine/lines.js";
import { EXERCISES } from "../../web/js/ui/lesson.js";

const web = new URL("../../web/", import.meta.url);
const SITE = "https://colile1.github.io/c-lines/";
const names = readdirSync(web).filter((name) => name.endsWith(".html"));
const pages = names.map((name) => ({ name, html: readFileSync(new URL(name, web), "utf8") }));
const part = (html, pattern) => pattern.exec(html)?.[1] ?? "";
const plain = (menu) => menu.replace(/ class="active" aria-current="page"/, "");

test("every page has the same menu, footer and security rule", () => {
  const first = pages[0].html;
  for (const { name, html } of pages) {
    for (const pattern of [/<nav[^>]*>(.*?)<\/nav>/s, /<footer[^>]*>(.*?)<\/footer>/s]) {
      assert.ok(part(html, pattern), name);
      assert.equal(plain(part(html, pattern)), plain(part(first, pattern)), name);
    }
    assert.match(html, /<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'">/, name);
    assert.ok(html.indexOf("Content-Security-Policy") < html.indexOf("<script"), `${name}: the rule must come before any script`);
  }
});

test("buttons and fields stay off until the page works", () => {
  for (const { name, html } of pages) {
    const controls = html.replace(/<dialog.*?<\/dialog>/s, "").match(/<(?:button|select|input)\b[^>]*>/g) ?? [];
    for (const control of controls) assert.match(control, / disabled data-wait>$/, `${name}: ${control}`);
  }
});

test("every page has one heading, its own title and a useful description", () => {
  for (const { name, html } of pages) {
    assert.equal(html.match(/<h1/g)?.length, 1, name);
    const description = part(html, /name="description" content="([^"]*)"/);
    if (name !== "404.html") assert.ok(description.length >= 50 && description.length <= 165, `${name}: ${description.length}`);
  }
  assert.equal(new Set(pages.map(({ html }) => part(html, /<title>(.*?)<\/title>/))).size, pages.length);
});

test("every page is in the site map under its own address", () => {
  const map = readFileSync(new URL("sitemap.xml", web), "utf8");
  for (const { name, html } of pages.filter((page) => page.name !== "404.html")) {
    const address = SITE + (name === "index.html" ? "" : name);
    assert.equal(part(html, /rel="canonical" href="([^"]*)"/), address);
    assert.ok(map.includes(`<loc>${address}</loc>`), name);
  }
});

test("links inside the site work, and nothing is loaded from elsewhere", () => {
  for (const { name, html } of pages) {
    for (const [, tag, url] of html.matchAll(/<(\w+)[^>]*?\s(?:href|src)="([^"]*)"/g)) {
      if (/^https?:/.test(url)) assert.ok(tag === "a" || url.startsWith(SITE), `${name} loads ${url}`);
      else if (!url.startsWith("data:") && tag !== "base") assert.ok(existsSync(new URL(url.split("#")[0], web)), `${name}: ${url}`);
    }
  }
});

test("the details for search engines can be read", () => {
  const data = JSON.parse(part(pages.find(({ name }) => name === "index.html").html, /<script type="application\/ld\+json">(.*?)<\/script>/s));
  assert.equal(data.url, SITE);
  assert.equal(data.offers.price, "0");
});

test("numbers and words written into pages match the game", () => {
  const html = (wanted) => pages.find(({ name }) => name === wanted).html;
  const rows = [...part(html("rules.html"), /id="points-table">.*?<tbody>(.*?)<\/tbody>/s).matchAll(/<td>(.*?)<\/td><td>(.*?)<\/td>/g)];
  assert.deepEqual(rows.map(([, length, points]) => [Number(length), Number(points)]), Object.entries(POINTS_FOR_LENGTH).map(([length, points]) => [Number(length), points]));
  assert.equal(part(html("learn.html"), /id="lesson-title">(.*?)</), EXERCISES[0].title);
  assert.equal(part(html("learn.html"), /id="status"[^>]*>(.*?)</), EXERCISES[0].task);
});
