// File: ai-client.js
// Purpose: Promise wrapper around the AI worker.
// Author: Colile

/** Start the worker. Output: ask(task, details) returning a promise of the result. */
export function startAi() {
  const worker = new Worker(new URL("../ai/worker.js", import.meta.url), { type: "module" });
  const waiting = new Map();
  let nextId = 1;

  const settle = (id, action) => {
    const entry = waiting.get(id);
    waiting.delete(id);
    if (entry) action(entry);
  };
  worker.addEventListener("message", ({ data }) => settle(data.id, ({ resolve, reject }) =>
    (data.error ? reject(new Error(data.error)) : resolve(data.result))));
  worker.addEventListener("error", () => {
    for (const id of [...waiting.keys()]) {
      settle(id, ({ reject }) => reject(new Error("The AI could not start in this browser")));
    }
  });

  return (task, details) => new Promise((resolve, reject) => {
    const id = nextId++;
    waiting.set(id, { resolve, reject });
    worker.postMessage({ id, task, ...details });
  });
}
