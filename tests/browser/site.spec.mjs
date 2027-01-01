// File: site.spec.mjs
// Purpose: Visit every page as a stranger would: no errors, nothing loaded from
//          elsewhere, nothing wider than the screen, and no accessibility faults.
// Author: Colile

import { readdirSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = readdirSync(new URL("../../web/", import.meta.url)).filter((name) => name.endsWith(".html") && name !== "404.html");
const LOOKS = { light: null, dark: { board: "midnight", pieces: "midnight", page: "dark" } };
const RULES = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

for (const name of PAGES) {
  for (const [look, saved] of Object.entries(LOOKS)) {
    test(`${name} in a ${look} look`, async ({ page, baseURL }) => {
      const problems = [];
      page.on("console", (message) => { if (["error", "warning"].includes(message.type())) problems.push(message.text()); });
      page.on("pageerror", (error) => problems.push(error.message));
      page.on("request", (request) => { if (!request.url().startsWith(baseURL) && !request.url().startsWith("data:")) problems.push(`asked for ${request.url()}`); });
      if (saved) await page.addInitScript((value) => localStorage.setItem("c-lines.look", value), JSON.stringify(saved));
      await page.goto(name);
      await page.waitForLoadState("networkidle");
      await expect(page.locator("h1")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), "sideways scrolling").toBeLessThanOrEqual(0);
      const { violations } = await new AxeBuilder({ page }).withTags(RULES).analyze();
      expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target).join(", ")}`)).toEqual([]);
      expect(problems).toEqual([]);
    });
  }
}

test("the checks can fail: a foreign script is refused and a fault is found", async ({ page }) => {
  await page.goto("about.html");
  const ran = await page.evaluate(async () => {
    const script = document.createElement("script");
    script.textContent = "window.foreign = true";
    document.body.append(script);
    document.querySelector("#version").style.color = getComputedStyle(document.body).backgroundColor;
    const refused = await fetch("https://example.com/").then(() => false, () => true);
    return { foreign: window.foreign ?? false, refused };
  });
  expect(ran).toEqual({ foreign: false, refused: true });
  const { violations } = await new AxeBuilder({ page }).withTags(RULES).analyze();
  expect(violations.map(({ id }) => id)).toContain("color-contrast");
});
