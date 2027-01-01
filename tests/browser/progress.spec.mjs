// File: progress.spec.mjs
// Purpose: Move progress from one browser to another, as a player would.
// Author: Colile

import { expect, test } from "@playwright/test";

const RECORD = { "points-1": { won: 3, lost: 1, drew: 0 }, "four-1": { won: 0, lost: 2, drew: 0 } };
const PUZZLES = { 1: { tries: 1, helped: false, onTime: true } };

/** Give a page some history before it loads. */
async function withHistory(page) {
  await page.goto("progress.html");
  await page.evaluate(([record, puzzles]) => {
    localStorage.setItem("c-lines.record", JSON.stringify(record));
    localStorage.setItem("c-lines.puzzles", JSON.stringify(puzzles));
  }, [RECORD, PUZZLES]);
  await page.reload();
}

test("progress moves to another browser by link, once", async ({ page, browser }) => {
  await withHistory(page);
  await expect(page.locator("#stats")).toContainText("6games finished");
  await expect(page.locator("#opponents")).toContainText("Next to beat: Strategist.");
  await page.getByRole("button", { name: "Make a link" }).click();
  await expect(page.getByRole("img", { name: /QR code/ })).toBeVisible();
  const link = await page.getByLabel("Your private link").inputValue();

  const other = await (await browser.newContext()).newPage();
  await other.goto(link);
  await expect(other.locator("#arrival-text")).toHaveText("The link contains 6 finished games, 3 wins and 1 solved puzzle.");
  await expect(other.locator("#stats")).toContainText("0games finished");
  await other.getByRole("button", { name: "Add it to this device" }).click();
  await expect(other.locator("#stats")).toContainText("6games finished");
  expect(new URL(other.url()).hash).toBe("");

  await other.getByLabel(/Paste it here/).fill(link);
  await other.getByRole("button", { name: "Open it" }).click();
  await other.getByRole("button", { name: "Add it to this device" }).click();
  await expect(other.locator("#stats")).toContainText("6games finished");
  await other.context().close();
});

test("a damaged link changes nothing and says so", async ({ page }) => {
  await withHistory(page);
  await page.goto("progress.html#p=1&r=points-1.9.0.0&z=&l=&g=&c=AAAA");
  await expect(page.locator("#page-banner")).toContainText("incomplete or damaged");
  await expect(page.locator("#arrival")).toBeHidden();
  await expect(page.locator("#stats")).toContainText("6games finished");
});

test("deleting asks first", async ({ page }) => {
  await withHistory(page);
  await page.getByRole("button", { name: "Delete everything" }).click();
  await page.getByRole("button", { name: "Keep my data" }).click();
  await expect(page.locator("#stats")).toContainText("6games finished");
  await page.getByRole("button", { name: "Delete everything" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete everything" }).click();
  await expect(page.locator("#stats")).toContainText("0games finished");
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
});
