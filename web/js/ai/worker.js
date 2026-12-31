// File: worker.js
// Purpose: Do the AI's thinking off the main thread so the page never freezes.
//          Message in: {id, task, ...}. Message out: {id, result} or {id, error}.
// Author: Colile

import { fromMoves } from "../engine/board.js";
import { chooseMove, moveValues } from "./opponents.js";
import { parseModel } from "./network.js";
import { reviewGame } from "./review.js";

const models = new Map();

/** Fetch a network once and keep it. Input: modelId. Output: promise of a parsed model. */
function loadModel(modelId) {
  if (!modelId) return Promise.resolve(null);
  if (!models.has(modelId)) {
    const url = new URL(`../../models/${modelId}.bin`, import.meta.url);
    const loading = fetch(url).catch(() => {
      throw new Error("The AI opponent did not download");
    }).then((response) => {
      if (!response.ok) throw new Error(`The AI opponent did not download (HTTP ${response.status})`);
      return response.arrayBuffer();
    }).then(parseModel);
    loading.catch(() => models.delete(modelId)); // allow a retry after a network drop
    models.set(modelId, loading);
  }
  return models.get(modelId);
}

const tasks = {
  async move({ moves, opponent }) {
    return chooseMove(fromMoves(moves), opponent, await loadModel(opponent.model));
  },
  async review({ moves, mode, human }) {
    return reviewGame(moves, mode, human);
  },
  async values({ moves, model }) {
    return moveValues(fromMoves(moves), await loadModel(model));
  },
};

self.addEventListener("message", async ({ data }) => {
  try {
    self.postMessage({ id: data.id, result: await tasks[data.task](data) });
  } catch (err) {
    self.postMessage({ id: data.id, error: err.message });
  }
});
