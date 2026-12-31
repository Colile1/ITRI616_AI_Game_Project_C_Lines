// File: line-chart.js
// Purpose: A small SVG line chart with axes, a key and a caption, in the house
//          style. Uses svgEl, chartKey and SERIES_COLOURS from charts.js.
// Author: Colile

const WIDTH = 760, HEIGHT = 280;
const EDGE = { top: 12, right: 12, bottom: 44, left: 56 };
const X_STEPS = 5, Y_STEPS = 4;

/**
 * Build a line chart.
 * Inputs: x - shared x values; series - [{name, values}], null leaves a gap;
 * options - {xTitle, yTitle, yMax, format, caption, label}.
 * Output: a <figure> element.
 */
export function lineChart(x, series, { xTitle, yTitle, yMax, format, caption, label }) {
  const figure = document.createElement("figure");
  figure.className = "chart-figure";
  const svg = svgEl("svg", { viewBox: `0 0 ${WIDTH} ${HEIGHT}`, class: "chart line-chart", role: "img", "aria-label": label });
  const xMax = Math.ceil(Math.max(...x) / 1000) * 1000;
  const toX = (v) => EDGE.left + (v / xMax) * (WIDTH - EDGE.left - EDGE.right);
  const toY = (v) => HEIGHT - EDGE.bottom - (v / yMax) * (HEIGHT - EDGE.top - EDGE.bottom);
  const text = (content, attrs) => {
    const el = svgEl("text", attrs);
    el.textContent = content;
    svg.append(el);
  };

  for (let n = 0; n <= Y_STEPS; n++) {
    const value = (yMax * n) / Y_STEPS;
    svg.append(svgEl("line", { x1: EDGE.left, x2: WIDTH - EDGE.right, y1: toY(value), y2: toY(value), stroke: "var(--border-light)" }));
    text(format(value), { x: EDGE.left - 8, y: toY(value) + 4, "text-anchor": "end", class: "tick" });
  }
  for (let n = 0; n <= X_STEPS; n++) {
    const value = (xMax * n) / X_STEPS;
    text(Math.round(value).toLocaleString("en"), { x: toX(value), y: HEIGHT - EDGE.bottom + 18, "text-anchor": n === X_STEPS ? "end" : "middle", class: "tick" });
  }
  text(xTitle, { x: (EDGE.left + WIDTH) / 2, y: HEIGHT - 6, "text-anchor": "middle", class: "axis-title" });
  text(yTitle, { x: 14, y: (HEIGHT - EDGE.bottom) / 2, "text-anchor": "middle", class: "axis-title", transform: `rotate(-90 14 ${(HEIGHT - EDGE.bottom) / 2})` });

  series.forEach(({ values }, n) => {
    let pen = "M";
    const path = values.map((value, k) => {
      if (value === null) { pen = "M"; return ""; }
      const step = `${pen}${toX(x[k]).toFixed(1)} ${toY(value).toFixed(1)}`;
      pen = "L";
      return step;
    }).join("");
    svg.append(svgEl("path", { d: path, stroke: SERIES_COLOURS[n] }));
  });

  if (series.length > 1) figure.append(chartKey(series.map((s) => s.name)));
  figure.append(svg);
  const words = document.createElement("figcaption");
  words.textContent = caption;
  figure.append(words);
  return figure;
}
