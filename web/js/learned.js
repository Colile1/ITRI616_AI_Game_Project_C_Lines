// File: learned.js
// Purpose: Fill the "How the AI learned" page from the data files.
// Author: Colile

import { lineChart } from "./ui/line-chart.js";

const byId = (id) => document.getElementById(id);
const percent = (rate) => `${Math.round(rate * 100)}%`;

/** Headline numbers. */
function drawStats({ facts }) {
  byId("stats").replaceChildren(...facts.map(({ value, label }) => {
    const tile = document.createElement("div");
    tile.className = "stat-tile";
    for (const [name, text] of [["stat-value", value], ["stat-label", label]]) {
      const el = document.createElement("div");
      el.className = name;
      el.textContent = text;
      tile.append(el);
    }
    return tile;
  }));
}

/** One table per game mode: opponents down, baselines across. */
function drawStrength({ opponents, baselines, modes }, { games, results }) {
  for (const [mode, rivals] of Object.entries(baselines)) {
    const rows = opponents.filter((o) => o.mode === mode && results[o.id]).map((o) => {
      const row = { Opponent: o.label, "Training games": o.games?.toLocaleString("en") ?? "none, uses rules" };
      for (const rival of rivals) {
        const { rate, range } = results[o.id][rival.id];
        row[`vs ${rival.label}`] = `${percent(rate)} (${percent(range[0])} to ${percent(range[1])})`;
      }
      return row;
    });
    byId("strength").append(heading(modes[mode].label), buildTable(rows));
  }
  byId("method").append(
    paragraph(`Each figure is the share of points from ${games} games, with half counted for a draw. Each side starts half of the games. The range in brackets is a 95% confidence interval.`),
    ...Object.values(baselines).flat().map((rival) => paragraph(`${rival.label}: ${rival.about}`)),
    paragraph("The table is produced by scripts/ladder.mjs, which plays the same code that runs on the Play page."),
  );
}

/** Training curves for both modes. */
function drawCharts(training, { modes }) {
  for (const [mode, run] of Object.entries(training)) {
    byId("charts").append(heading(modes[mode].label), lineChart(run.game, [
      { name: "Against random moves", values: run.win_rate_vs_random },
      { name: "Against the line builder", values: run.win_rate_vs_heuristic },
      ...(run.win_rate_vs_teacher ? [{ name: "Against the score counter", values: run.win_rate_vs_teacher }] : []),
    ], {
      xTitle: "Training games played", yTitle: "Win rate (higher is better)", yMax: 1, format: percent,
      caption: modes[mode].curve, label: `Win rate during training, ${modes[mode].label}`,
    }));
  }
}

async function main() {
  try {
    const [config, ladder, training] = await Promise.all(
      ["opponents", "ladder", "training"].map((name) => apiCall(`data/${name}.json`)));
    drawStats(config);
    byId("strength-verdict").textContent = config.verdict;
    drawStrength(config, ladder);
    drawCharts(training, config);
    config.limits.forEach((text) => {
      const item = document.createElement("li");
      item.textContent = text;
      byId("limits").append(item);
    });
  } catch (err) {
    showBanner(byId("page-banner"), `The results did not load (${err.message}). Reload the page to try again.`);
  }
}

main();
