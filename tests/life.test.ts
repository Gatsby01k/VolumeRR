import assert from "node:assert/strict";
import test from "node:test";
import { life, lifeById, type LifeId } from "../lib/life";

test("no state leads back to sending", () => {
  for (const state of life) {
    for (const next of state.next) assert.ok(lifeById[next], next);
    if (state.id !== "received") assert.ok(!state.next.includes("sent"));
    assert.ok(!state.next.includes("received"));
  }
});

test("an unknown payment ends only with proof, a closed order can still be paid", () => {
  assert.deepEqual(lifeById.unknown.next, ["paid", "declined"]);
  assert.deepEqual(lifeById.expired.next, ["late"]);
});

test("every state can be reached from the first one", () => {
  const seen = new Set<LifeId>();
  const walk = (id: LifeId) => {
    if (seen.has(id)) return;
    seen.add(id);
    lifeById[id].next.forEach(walk);
  };
  walk("received");
  assert.equal(seen.size, life.length);
});
