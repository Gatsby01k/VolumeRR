import test from "node:test";
import assert from "node:assert/strict";
import {
  blendPose,
  cornerOnScreen,
  flatPolygon,
  peel,
  pulledTo,
  solveCurl,
  type Point,
} from "../components/gl/curl";
import {
  frameOf,
  place,
  reliefs,
  type MarketId,
} from "../components/gl/relief";
import { sunOver } from "../components/gl/sun";

const screens: [string, number, number][] = [
  ["phone", 390, 844],
  ["small phone", 320, 568],
  ["tablet", 820, 1180],
  ["laptop", 1440, 900],
  ["wide", 2560, 1080],
];
const area = (polygon: Point[]) =>
  Math.abs(
    polygon.reduce((sum, [x, y], i) => {
      const [nx, ny] = polygon[(i + 1) % polygon.length];
      return sum + x * ny - nx * y;
    }, 0) / 2,
  );

test("The cover peels away steadily and leaves nothing behind", () => {
  for (const [name, w, h] of screens) {
    let left = w * h;
    for (let step = 0; step <= 60; step++) {
      const flat = area(flatPolygon(solveCurl(w, h, peel(step / 60, w, h))));
      assert(flat <= left + 1, `${name}: the cover came back at ${step / 60}`);
      left = flat;
    }
    assert(left < 1, `${name}: ${left} px of the cover never left`);
  }
});

test("At rest the lifted corner stays on the page", () => {
  for (const [name, w, h] of screens) {
    const [x, y] = cornerOnScreen(solveCurl(w, h, peel(0, w, h)));
    assert(x > 0 && x < w && y > 0 && y < h, `${name}: ${x}, ${y}`);
  }
});

test("A pulled corner follows the hand", () => {
  for (const [name, w, h] of screens)
    for (const [fx, fy] of [
      [0.75, 0.75],
      [0.6, 0.8],
      [0.5, 0.6],
      [0.8, 0.5],
    ]) {
      const hand: Point = [w * fx, h * fy];
      const corner = cornerOnScreen(solveCurl(w, h, pulledTo(hand, w, h)), {
        ripple: 0,
        phase: 0,
        drag: 0,
        grip: 0,
      });
      const miss = Math.hypot(corner[0] - hand[0], corner[1] - hand[1]);
      assert(
        miss < Math.hypot(w, h) * 0.12,
        `${name}: ${Math.round(miss)} px from the hand at ${fx}, ${fy}`,
      );
    }
});

test("Letting go returns to exactly the resting pose", () => {
  const rest = peel(0, 1440, 900),
    held = pulledTo([700, 500], 1440, 900);
  assert.deepEqual(blendPose(rest, held, 0), rest);
  assert.deepEqual(blendPose(rest, held, 1), held);
});

test("Light falls on each market from where the sun is", () => {
  const at = (iso: string, lon: number, lat: number) =>
    sunOver(new Date(iso), lon, lat);
  // Equinox and solstice noon stand overhead on the equator and the tropic.
  assert(at("2026-03-20T12:07:00Z", 0, 0).altitude > 88);
  assert(at("2026-06-21T12:02:00Z", 0, 23.44).altitude > 88);
  // Lima in December: the sun crosses south of the city at about 78 degrees.
  const lima = at("2026-12-25T17:08:00Z", ...reliefs.peru.city);
  assert(Math.abs(lima.altitude - 78.6) < 1.5, String(lima.altitude));
  assert(Math.abs(lima.azimuth - 180) < 12, String(lima.azimuth));
  // Midnight in Accra is dark; morning in Dar es Salaam is lit from the east.
  assert(at("2026-12-25T00:00:00Z", ...reliefs.ghana.city).altitude < -50);
  const morning = at("2026-12-25T04:30:00Z", ...reliefs.tanzania.city);
  assert(morning.altitude > 5 && morning.altitude < 40);
  assert(morning.azimuth > 70 && morning.azimuth < 140);
});

test("Every map fits its frame, keeps its proportions and holds its city", () => {
  for (const id of Object.keys(reliefs) as MarketId[]) {
    const relief = reliefs[id],
      frame = frameOf(relief);
    assert.equal(relief.outline.length % 2, 0);
    const points: Point[] = [];
    for (let i = 0; i < relief.outline.length; i += 2)
      points.push(place(frame, relief.outline[i], relief.outline[i + 1]));
    assert(
      points.every(([x, y]) => Math.abs(x) <= 0.501 && Math.abs(y) <= 0.501),
      `${id} leaves its frame`,
    );
    const [x, y] = place(frame, ...relief.city);
    let inside = false,
      nearest = Infinity;
    points.forEach(([ax, ay], i) => {
      const [bx, by] = points[(i + 1) % points.length];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax)
        inside = !inside;
      const t = Math.max(
        0,
        Math.min(
          1,
          ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) /
            ((bx - ax) ** 2 + (by - ay) ** 2),
        ),
      );
      nearest = Math.min(
        nearest,
        Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t),
      );
    });
    // A coastal city may sit just off a simplified coastline.
    assert(inside || nearest < 0.03, `${id}: the city is ${nearest} away`);
  }
});
