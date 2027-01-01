// File: steady.spec.mjs
// Purpose: Load every page over a slow connection and check that nothing jumps
//          while it fills in. People press the wrong thing when a page moves.
// Author: Colile

import { readdirSync } from "node:fs";
import { expect, test } from "@playwright/test";

const PAGES = readdirSync(new URL("../../web/", import.meta.url)).filter((name) => name.endsWith(".html") && name !== "404.html");
const LIMIT = 0.05; // Google calls anything below 0.1 good

for (const name of PAGES) {
  test(`${name} does not jump while loading`, async ({ page, context, browserName }) => {
    test.skip(browserName !== "chromium", "Only Chromium measures this");
    const connection = await context.newCDPSession(page);
    await connection.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 90000 });
    await page.addInitScript(() => {
      window.jumps = [];
      new PerformanceObserver((list) => list.getEntries().forEach((entry) => window.jumps.push({
        size: entry.value, moved: entry.sources.map(({ node, previousRect, currentRect }) => `${node?.id || node?.className || node?.nodeName} ${Math.round(previousRect.top)}>${Math.round(currentRect.top)}`),
      }))).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto(name);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(300);
    const jumps = await page.evaluate(() => window.jumps);
    expect(jumps.reduce((sum, { size }) => sum + size, 0), JSON.stringify(jumps)).toBeLessThanOrEqual(LIMIT);
  });
}
