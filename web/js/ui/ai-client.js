// File: ai-client.js
// Purpose: Promise wrapper around the AI worker. A worker that fails to load is
//          thrown away, and the next question starts a fresh one.
// Author: Colile

const spawnWorker = () => new Worker(new URL("../ai/worker.js", import.meta.url), { type: "module" });

/**
 * Prepare the AI.
 * Input: spawn - creates a worker; tests pass a stand-in.
 * Output: ask(task, details), which returns a promise of the result.
 */
export function startAi(spawn = spawnWorker) {
  const waiting = new Map();
  let worker = null;
  let nextId = 1;

  const settle = (id, action) => {
    const entry = waiting.get(id);
    waiting.delete(id);
    if (entry) action(entry);
  };

  const start = () => {
    const fresh = spawn();
    fresh.addEventListener("message", ({ data }) => settle(data.id, ({ resolve, reject }) =>
      (data.error ? reject(new Error(data.error)) : resolve(data.result))));
    fresh.addEventListener("error", () => {
      if (worker === fresh) worker = null;
      for (const id of [...waiting.keys()]) settle(id, ({ reject }) => reject(new Error("The AI did not load")));
    });
    return fresh;
  };

  worker = start(); // load early, so the first reply is quick
  return (task, details) => new Promise((resolve, reject) => {
    const id = nextId++;
    waiting.set(id, { resolve, reject });
    worker ??= start();
    worker.postMessage({ id, task, ...details });
  });
}
