// File: ai-client.test.mjs
// Purpose: Check that the page recovers when the AI worker fails to load.
// Author: Colile

import assert from "node:assert/strict";
import { test } from "node:test";
import { startAi } from "../../web/js/ui/ai-client.js";

/** A stand-in worker that answers every question, unless it is broken. */
class FakeWorker extends EventTarget {
  constructor(broken) {
    super();
    this.broken = broken;
  }

  postMessage({ id, task }) {
    if (this.broken) return;
    const data = task === "bad" ? { id, error: "No such move" } : { id, result: task };
    this.dispatchEvent(Object.assign(new Event("message"), { data }));
  }
}

test("answers and errors reach the right caller", async () => {
  const ask = startAi(() => new FakeWorker(false));
  assert.equal(await ask("move", {}), "move");
  await assert.rejects(ask("bad", {}), /No such move/);
});

test("a worker that fails before or during a question is replaced", async () => {
  const made = [];
  const ask = startAi(() => {
    made.push(new FakeWorker(made.length < 2));
    return made.at(-1);
  });
  made[0].dispatchEvent(new Event("error")); // failed before anyone asked
  const pending = ask("move", {});
  made[1].dispatchEvent(new Event("error")); // failed while a question waited
  await assert.rejects(pending, /did not load/);
  assert.equal(await ask("move", {}), "move");
  assert.equal(made.length, 3);
});
