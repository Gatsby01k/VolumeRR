import test from "node:test";
import assert from "node:assert/strict";
import { createSteps } from "../components/world/motion";

/** Seconds on the clock until a drawing has told one second of its story. */
function oneSecond(framesPerSecond: number) {
  const stepOf = createSteps();
  let told = 0,
    clock = 0;
  while (told < 0.999) {
    told += stepOf(1 / framesPerSecond);
    clock += 1 / framesPerSecond;
  }
  return clock;
}

test("A smooth drawing takes the time as it is", () => {
  const stepOf = createSteps();
  for (const spent of [0.016, 0.017, 0.008, 0.033, 0.049, 0.016])
    assert.equal(stepOf(spent), spent);
});

test("One long frame is let go, and nothing leaps", () => {
  const stepOf = createSteps();
  assert.deepEqual(
    [0.016, 0.4, 0.016, 1.2, 0.017].map((spent) => stepOf(spent)),
    [0.016, 0.05, 0.016, 0.05, 0.017],
  );
});

test("A slow computer keeps to the clock", () => {
  for (const rate of [15, 10, 4]) assert.ok(oneSecond(rate) <= 1.6, `${rate}`);
  assert.ok(oneSecond(2) <= 2.5);
  // However long a frame takes, the story goes on by steps that can be seen.
  const stepOf = createSteps();
  assert.deepEqual(
    [3, 3, 3].map((spent) => stepOf(spent)),
    [0.05, 0.3, 0.3],
  );
});
