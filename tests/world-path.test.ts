import test from "node:test";
import assert from "node:assert/strict";
import {
  closestTo,
  deepest,
  firstFront,
  layRail,
  railAt,
  reachOf,
  type Knot,
} from "../components/world/path";
import { knotsFrom, type Box } from "../components/world/route";
import { homeRoute } from "../components/home/route";

const knot = (x: number, y: number, more: Partial<Knot> = {}): Knot => ({
  x,
  y,
  z: 0,
  roll: 0,
  width: 96,
  ...more,
});
const bends = [
  knot(900, 100),
  knot(200, 300, { front: true }),
  knot(700, 700),
  knot(300, 1200, { park: true, front: false }),
  knot(800, 1800),
];

test("The rail runs through its knots at an even step", () => {
  const path = layRail(bends);
  const at = (i: number) => [path.point[i * 4], path.point[i * 4 + 1]];
  for (const { x, y } of bends) {
    let near = Infinity;
    for (let i = 0; i < path.count; i++)
      near = Math.min(near, Math.hypot(at(i)[0] - x, at(i)[1] - y));
    assert.ok(near < 6, `${near.toFixed(1)} px away from ${x}, ${y}`);
  }
  const step = path.length / (path.count - 1);
  for (let i = 1; i < path.count; i++) {
    const [ax, ay] = at(i - 1),
      [bx, by] = at(i);
    assert.ok(Math.abs(Math.hypot(bx - ax, by - ay) - step) < step * 0.12);
  }
  assert.ok(path.park > 0 && path.park < path.length);
});

test("What rides the rail stands upright on it", () => {
  const path = layRail(bends);
  for (let s = 0; s <= path.length; s += path.length / 40) {
    const { tangent, normal, width } = railAt(path, s);
    const dot = tangent.reduce((sum, n, i) => sum + n * normal[i], 0);
    assert.ok(Math.abs(Math.hypot(...tangent) - 1) < 1e-6);
    assert.ok(Math.abs(Math.hypot(...normal) - 1) < 1e-6);
    assert.ok(Math.abs(dot) < 0.02, `leans by ${dot}`);
    assert.ok(Math.abs(width - 96) < 1e-3);
  }
});

test("The way down never goes back up, even where the rail loops", () => {
  const path = layRail([
    knot(100, 0),
    knot(600, 500),
    knot(400, 260),
    knot(200, 480),
    knot(700, 1100),
  ]);
  const reach = deepest(path);
  let before = 0;
  for (let y = -50; y < 1250; y += 25) {
    const now = reachOf(path, reach, y);
    assert.ok(now >= before, `${now} after ${before}`);
    before = now;
  }
  assert.equal(reachOf(path, reach, -1), 0);
  assert.equal(reachOf(path, reach, 5000), path.length);
});

test("The rail changes its layer on a slope that both layers share", () => {
  const path = layRail(bends);
  const side = Array.from(
    { length: path.count },
    (_, i) => path.tangent[i * 4 + 3],
  );
  assert.ok(side.some((n) => n > 0.99) && side.some((n) => n < 0.01));
  for (let i = 1; i < side.length; i++)
    assert.ok(Math.abs(side[i] - side[i - 1]) < 0.06);
});

test("Every point of the home route names a place that the page marks", async () => {
  const { readdirSync, readFileSync } = await import("node:fs");
  const page = ["components/home", "components/parts"]
    .flatMap((folder) =>
      readdirSync(folder)
        .filter((file) => file.endsWith(".tsx"))
        .map((file) => readFileSync(`${folder}/${file}`, "utf8")),
    )
    .join("\n");
  const marked = new Set(
    [...page.matchAll(/data-rail="([\w-]+)"/g)].map((m) => m[1]),
  );
  // Lists of cards build the name from their data: data-rail={`flow-${id}`}.
  const built = [...page.matchAll(/data-rail=\{`([\w-]+)\$\{/g)].map(
    (m) => m[1],
  );
  assert.deepEqual(built.sort(), ["flow-", "place-"]);
  for (const width of [390, 1440])
    for (const { on } of homeRoute(width))
      assert.ok(
        marked.has(on) || built.some((start) => on.startsWith(start)),
        `Nobody marks "${on}"`,
      );
});

test("A stop without its element is left out instead of breaking the rail", () => {
  const boxes = new Map<string, Box>([
    ["a", { left: 0, top: 0, width: 1000, height: 500, tone: 0 }],
  ]);
  const knots = knotsFrom(
    [
      { on: "a", x: 0.5, y: 0.5, z: 40, roll: 20, front: true },
      { on: "gone", x: 0.1, y: 0.1, z: 90 },
      { on: "a", x: 1, y: 1, dx: 10 },
    ],
    boxes,
    2,
  );
  assert.equal(knots.length, 2);
  assert.deepEqual([knots[0].x, knots[0].y, knots[0].z], [500, 250, 80]);
  // Height carries on from the stop before, also from the missing one.
  assert.deepEqual([knots[1].x, knots[1].z, knots[1].front], [1020, 180, true]);
});

test("The rail is found again where it passes a spot on the page", () => {
  const path = layRail(bends);
  for (const { x, y } of bends) {
    const near = railAt(path, closestTo(path, x, y));
    assert.ok(Math.hypot(near.x - x, near.y - y) < 6);
  }
  assert.ok(closestTo(path, 900, 100) < closestTo(path, 800, 1800));
});

test("The rail leaves the phone where it first comes up to the front", () => {
  const path = layRail(bends),
    out = firstFront(path);
  assert.ok(out > 0 && out < path.length);
  assert.equal(railAt(path, out + 40).front, true);
  assert.equal(railAt(path, Math.max(0, out - 200)).front, false);
  assert.equal(firstFront(layRail([knot(0, 0), knot(0, 900)])), 0);
});

test("A payment can wait where the route says so, in the order of the way", () => {
  const path = layRail(
    bends.map((bend, i) => ({ ...bend, hold: i === 1 || i === 3 })),
  );
  assert.equal(path.holds.length, 2);
  assert.ok(path.holds[0] < path.holds[1]);
  for (const [n, i] of [1, 3].entries()) {
    const at = railAt(path, path.holds[n]);
    assert.ok(Math.hypot(at.x - bends[i].x, at.y - bends[i].y) < 6);
  }
  assert.deepEqual(layRail(bends).holds, []);
});
