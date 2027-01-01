// File: quality-marks.mjs
// Purpose: Run Google's Lighthouse on the main pages and fail below the limits
//          of docs/plans/007-prototype-to-product.md. It imitates a slow phone.
// Author: Colile
//
// Usage, in CI: node scripts/quality-marks.mjs http://127.0.0.1:4173/

import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";

const LIGHTHOUSE = "lighthouse@12.8.2"; // fetched when needed; only for this check
const PAGES = ["", "learn.html", "puzzle.html", "progress.html", "learned.html", "about.html"];
const LIMITS = { performance: 90, accessibility: 95, "best-practices": 95, seo: 95 };

const rows = PAGES.map((page) => {
  const report = JSON.parse(execFileSync("npx", ["--yes", LIGHTHOUSE, process.argv[2] + page, "--quiet", "--output=json", "--chrome-flags=--headless=new --no-sandbox"],
    { maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "inherit"] }));
  const marks = Object.keys(LIMITS).map((name) => Math.round(report.categories[name].score * 100));
  const faults = Object.values(report.audits).filter((audit) => audit.score !== null && audit.score < 0.9 && audit.scoreDisplayMode !== "informative").map((audit) => audit.id);
  return { page: page || "index.html", marks, faults };
});

const table = ["| Page | Speed | Accessibility | Good practice | Search |", "|---|---|---|---|---|",
  ...rows.map(({ page, marks }) => `| ${page} | ${marks.join(" | ")} |`)].join("\n");
console.log(table);
rows.forEach(({ page, faults }) => console.log(`${page}: ${faults.join(", ") || "no findings"}`));
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${table}\n`);

const limits = Object.values(LIMITS);
if (rows.some(({ marks }) => marks.some((mark, n) => mark < limits[n]))) {
  console.error(`Below the limits: ${limits.join(", ")}`);
  process.exit(1);
}
