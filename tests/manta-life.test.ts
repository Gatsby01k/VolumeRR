import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { createMood, live } from "../components/world/life";
import {
  BODY_VERTICES,
  bodyIndices,
  createBody,
  REST,
  STRIDE,
} from "../components/world/manta-body";

const calm = {
  delta: 1 / 60,
  clock: 0,
  still: false,
  flight: 0,
  lean: 0,
  sad: false,
  unsure: false,
  toX: 0,
  toY: 0,
};
/** Lives through `seconds` and returns the pose at the end and on the way. */
function after(
  seconds: number,
  now: Partial<typeof calm>,
  mood = createMood(),
) {
  const pose = { ...REST },
    way: (typeof pose)[] = [];
  for (let i = 0; i < seconds * 60; i++) {
    live(mood, pose, { ...calm, clock: i / 60, ...now });
    way.push({ ...pose });
  }
  return { pose, mood, way };
}

test("She looks at what she is shown, on both axes", () => {
  const right = after(2, { toX: 400, toY: 0 }).pose,
    below = after(2, { toX: 0, toY: 400 }).pose;
  assert.ok(right.lookX > 0.9 && Math.abs(right.lookY) < 0.05);
  assert.ok(below.lookY < -0.9 && Math.abs(below.lookX) < 0.05);
  // Something right in front of her is no reason to roll the eyes.
  assert.ok(Math.abs(after(2, { toX: 8, toY: 0 }).pose.lookX) < 0.1);
});

test("Her face tells good news, bad news and an unknown apart", () => {
  const glad = createMood();
  glad.joy = 1;
  const face = {
    calm: after(3, {}).pose,
    glad: after(0.1, {}, glad).pose,
    sad: after(3, { sad: true }).pose,
    unsure: after(3, { unsure: true }).pose,
  };
  assert.ok(face.glad.smile > face.calm.smile);
  assert.ok(face.sad.smile < 0, "a frown, not a smaller smile");
  assert.ok(face.unsure.smile < face.calm.smile && face.unsure.smile > 0);
  assert.ok(face.glad.brow > 0 && face.sad.brow < 0 && face.unsure.brow > 0);
  // In doubt she looks from one side to the other.
  const eyes = after(8, { unsure: true, toX: 300 }).way.map((p) => p.lookX);
  assert.ok(Math.min(...eyes) < -0.4 && Math.max(...eyes) > 0.4);
});

test("Joy and the roll come to an end by themselves", () => {
  const mood = createMood();
  mood.joy = mood.spin = 1;
  after(1.2, {}, mood);
  assert.equal(mood.spin, 0);
  after(10, {}, mood);
  assert.ok(mood.joy < 0.01);
});

test("With reduced motion nothing about her moves", () => {
  const { way } = after(6, { still: true, toX: 200, toY: 90 });
  for (const pose of way.slice(1)) assert.deepEqual(pose, way[0]);
  assert.equal(way[0].lid < 0.1, true, "her eyes are open");
  // What happened still shows on her face, and at once.
  assert.ok(after(1 / 60, { still: true, sad: true }).pose.smile < 0);
});

test("Her body stays whole in every pose", () => {
  const body = createBody(),
    order = bodyIndices();
  assert.ok(Math.max(...order) < BODY_VERTICES);
  for (const lift of [-30, 0, 45])
    for (const tailSide of [-90, 30]) {
      const { data } = body.shape({ ...REST, liftLeft: lift, tailSide });
      for (let v = 0; v < BODY_VERTICES; v++) {
        const at = data.subarray(v * STRIDE, (v + 1) * STRIDE);
        assert.ok(at.every(Number.isFinite), `vertex ${v}`);
        assert.ok(Math.hypot(at[0], at[1], at[2]) < 2.6);
      }
    }
  // Both eyes sit at the same height, on their own side.
  body.shape(REST);
  const [left, right] = [-0.196, 0.196].map((k) => body.spot(k, 0.43).at);
  assert.ok(left[0] < 0 && right[0] > 0);
  assert.ok(Math.abs(left[1] - right[1]) < 0.01);
});

test("Manta on the other pages costs little more than a picture", () => {
  const code = [
    "components/live-manta.tsx",
    "components/gl/core.ts",
    ...[
      "companion",
      "life",
      "motion",
      "manta-body",
      "manta-gl",
      "rail-gl",
      "studio",
    ].map((name) => `components/world/${name}.ts`),
  ].map((path) => readFileSync(path));
  const weight =
    gzipSync(Buffer.concat(code)).length +
    statSync("public/brand/manta-live.webp").size;
  assert.ok(weight < 60 * 1024, `${Math.round(weight / 1024)} KB`);
});
