// File: playwright.config.mjs
// Purpose: Run tests/browser in the engines behind Chrome, Firefox and Safari,
//          and at two phone sizes.
// Author: Colile
//
// SITE=https://... tests a published site instead of the files here.
// On a computer with only one browser: BROWSER_PATH=/path/to/chrome npm run test:browser -- --project=chrome

import { defineConfig, devices } from "@playwright/test";

const PORT = 4173;
const site = process.env.SITE ?? `http://127.0.0.1:${PORT}/`;
const own = process.env.BROWSER_PATH ? { launchOptions: { executablePath: process.env.BROWSER_PATH } } : {};

export default defineConfig({
  testDir: "tests/browser",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 4 : 3,
  reporter: process.env.CI ? [["list"], ["github"]] : "line",
  use: { baseURL: site, trace: "retain-on-failure" },
  webServer: process.env.SITE ? undefined : { command: `node scripts/serve.mjs ${PORT}`, url: site, env: { RELEASE: "test" }, reuseExistingServer: !process.env.CI },
  projects: [
    { name: "chrome", use: { ...devices["Desktop Chrome"], ...own } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "safari", use: { ...devices["Desktop Safari"] } },
    { name: "android", use: { ...devices["Pixel 7"], ...own } },
    { name: "iphone", use: { ...devices["iPhone 15"] } },
  ],
});
