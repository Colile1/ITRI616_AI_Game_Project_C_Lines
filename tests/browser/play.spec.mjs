// File: play.spec.mjs
// Purpose: A first visit from start to finish: lesson, first game, sound, a
//          game finished with the keyboard, the puzzle, and playing offline.
// Author: Colile

import { expect, test } from "@playwright/test";

const cell = (page, name) => page.locator("#board").getByRole("gridcell", { name: new RegExp(`^${name},`) });

test("a new visitor learns the game and plays", async ({ page }) => {
  await page.goto("");
  await page.getByRole("link", { name: "Learn by playing" }).click();
  await cell(page, "H8").click();
  await expect(page.locator("#status")).toContainText("Try again");
  for (const name of ["C4", "D3", "F5"]) {
    await cell(page, name).click();
    await page.getByRole("button", { name: "Next exercise" }).click();
  }
  await page.getByRole("button", { name: "Show me" }).click();
  await expect(cell(page, "E4")).toHaveAccessibleName(/suggested/);
  await cell(page, "E4").click();
  await page.getByRole("link", { name: "Play your first game" }).click();
  await expect(page.locator("#welcome")).toBeHidden();
  await cell(page, "D4").click();
  await expect(page.locator("#status")).toContainText("Your turn", { timeout: 20000 });
  await expect(page.locator("#board").getByRole("gridcell", { name: /Apprentice/ })).toHaveCount(1);
});

test("the welcome goes away for good", async ({ page }) => {
  await page.goto("");
  await page.getByRole("button", { name: "No thanks" }).click();
  await page.reload();
  await expect(page.locator("#status")).toContainText("Your turn");
  await expect(page.locator("#welcome")).toBeHidden();
});

test("a game can be won with the keyboard alone", async ({ page }) => {
  await page.goto("");
  await page.locator("#mode").selectOption("first_to_four");
  await page.locator("#opponent").selectOption("two-players");
  await cell(page, "A1").focus();
  // Disc takes A1 to D1, ring takes A2 to C2.
  for (const key of ["Enter", "ArrowDown", "Enter", "ArrowUp", "ArrowRight", "Enter", "ArrowDown", "Enter", "ArrowUp", "ArrowRight", "Enter", "ArrowDown", "Enter", "ArrowUp", "ArrowRight", "Enter"]) await page.keyboard.press(key);
  await expect(page.locator("#status")).toHaveText("Disc wins.");
});

test("sounds are off until switched on, and the choice stays", async ({ page }) => {
  await page.goto("");
  await page.getByRole("button", { name: "Look and sound" }).click();
  const sounds = page.getByRole("checkbox", { name: /quiet sounds/ });
  await expect(sounds).not.toBeChecked();
  await sounds.check();
  await page.reload();
  await page.getByRole("button", { name: "Look and sound" }).click();
  await expect(sounds).toBeChecked();
});

test("the puzzle opens and answers", async ({ page }) => {
  await page.goto("puzzle.html");
  await page.getByRole("button", { name: "Show the move" }).click();
  await page.locator("#board .hint").click();
  await expect(page.locator("#status")).toContainText(/Good\.|Solved/);
});

test("the whole board fits on a laptop screen at the first visit", async ({ page, isMobile }) => {
  test.skip(isMobile, "a phone scrolls");
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("");
  await expect(page.locator("#status")).toContainText("Your turn");
  await expect(cell(page, "H8")).toBeInViewport({ ratio: 1 });
});

test("a win leads on to the next opponent", async ({ page }) => {
  // One move from a win: disc holds A1 to C1, against the first opponent.
  await page.goto("");
  const link = await page.evaluate(async () => {
    const { encodeGame } = await import("./js/ui/share.js");
    const { opponents } = await (await fetch("data/opponents.json")).json();
    const [first] = opponents.filter((o) => o.mode === "first_to_four");
    return encodeGame({ mode: "first_to_four", opponentId: first.id, human: 1, moves: [0, 56, 1, 58, 2, 61] });
  });
  await page.goto(`#${link.replace(/^#/, "")}`);
  await page.getByRole("button", { name: "Play from here" }).click();
  await cell(page, "D1").click();
  await expect(page.locator("#status")).toHaveText("You won.");
  const before = await page.locator("#opponent").inputValue();
  await expect(page.locator("#next-opponent")).toBeVisible();
  await page.locator("#next-opponent").click();
  await expect(page.locator("#status")).toContainText("Your turn");
  expect(await page.locator("#opponent").inputValue()).not.toBe(before);
});

test("buttons wait until the page works", async ({ page }) => {
  let release;
  const held = new Promise((resolve) => { release = resolve; });
  await page.route("**/puzzles.json", async (route) => { await held; await route.continue(); });
  await page.goto("puzzle.html");
  const answer = page.getByRole("button", { name: "Show the move" });
  await expect(answer).toBeDisabled();
  release();
  await answer.click(); // waits until it is switched on
  await expect(page.locator("#board .hint")).toHaveCount(1);
});

test("the game works without a connection", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "Playwright can only cut the connection of a service worker in Chromium");
  await page.goto("");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await expect(page.locator("#status")).toContainText("Your turn");
  await context.setOffline(true);
  await page.goto("learn.html");
  await expect(page.locator("#lesson-title")).toHaveText("Make a line");
  await page.goto("index.html");
  await page.locator("#opponent").selectOption("points-3"); // needs no network file
  await cell(page, "D4").click();
  await expect(page.locator("#board").getByRole("gridcell", { name: /Calculator/ })).toHaveCount(1);
});
