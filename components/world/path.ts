// The rail as a curve in page space: x and y are CSS pixels of the document
// (y grows downwards, as on the page), z rises from the page to the reader.

export type Knot = {
  x: number;
  y: number;
  z: number;
  /** Degrees around the direction of travel. 0 shows the lime bed. */
  roll: number;
  /** Width of the rail in pixels. */
  width: number;
  /** Drawn above the page's text instead of behind it. */
  front?: boolean;
  /** Brightness of the page underneath: 0 graphite, 1 paper. */
  tone?: number;
  /** Marks this knot; its distance is returned as `park`. */
  park?: boolean;
  /** Its distance is added to `holds`. */
  hold?: boolean;
  /** Its distance is returned as `part`. */
  part?: boolean;
};

export type RailPath = {
  count: number;
  /** Total length in pixels. */
  length: number;
  /** Distance of the marked knot from the start, or 0. */
  park: number;
  /** Distances at which a payment waits in sight below the phone. */
  holds: number[];
  /** Distance at which Manta lets go of the end of the rail, or 0. */
  part: number;
  /** Per sample: x, y, z (page space), brightness of the page below. */
  point: Float32Array;
  /** Per sample: normal of the bed, width. */
  normal: Float32Array;
  /** Per sample: direction of travel, 1 when drawn above the text. */
  tangent: Float32Array;
};

export type RailPlace = {
  x: number;
  y: number;
  z: number;
  width: number;
  front: boolean;
  tangent: [number, number, number];
  normal: [number, number, number];
};

const unit = (x: number, y: number, z: number): [number, number, number] => {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
};

/**
 * A natural cubic spline: position, slope and bend all run through the knots
 * without a step, so light slides along the rail instead of jumping.
 */
function spline(times: number[], values: number[]) {
  const n = times.length;
  const bend = new Float64Array(n),
    upper = new Float64Array(n);
  for (let i = 1; i < n - 1; i++) {
    const a = times[i] - times[i - 1],
      b = times[i + 1] - times[i];
    const pull =
      6 * ((values[i + 1] - values[i]) / b - (values[i] - values[i - 1]) / a);
    const down = 2 * (a + b) - a * upper[i - 1];
    upper[i] = b / down;
    bend[i] = (pull - a * bend[i - 1]) / down;
  }
  bend[n - 1] = 0;
  for (let i = n - 2; i >= 0; i--) bend[i] -= upper[i] * bend[i + 1];
  return (i: number, f: number) => {
    const h = times[i + 1] - times[i],
      a = 1 - f;
    return (
      a * values[i] +
      f * values[i + 1] +
      ((a * a * a - a) * bend[i] + (f * f * f - f) * bend[i + 1]) *
        ((h * h) / 6)
    );
  };
}

/** Runs a smooth curve through the knots and resamples it at an even step. */
export function layRail(knots: Knot[], step = 9): RailPath {
  const times = [0];
  for (let i = 1; i < knots.length; i++) {
    const a = knots[i - 1],
      b = knots[i];
    times.push(
      times[i - 1] +
        Math.pow(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) || 1, 0.62),
    );
  }
  const run = (key: "x" | "y" | "z" | "roll" | "width") =>
    spline(
      times,
      knots.map((knot) => knot[key]),
    );
  const [x, y, z, roll, width] = [
    run("x"),
    run("y"),
    run("z"),
    run("roll"),
    run("width"),
  ];
  const dense: number[][] = [];
  const held: number[] = [];
  let marked = 0,
    parted = 0;
  for (let i = 0; i < knots.length - 1; i++) {
    if (knots[i].park) marked = dense.length;
    if (knots[i].part) parted = dense.length;
    if (knots[i].hold) held.push(dense.length);
    const a = knots[i],
      b = knots[i + 1];
    const pieces = Math.max(
      8,
      Math.ceil(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / 4),
    );
    for (let k = 0; k < pieces + (i === knots.length - 2 ? 1 : 0); k++) {
      const f = k / pieces;
      dense.push([
        x(i, f),
        y(i, f),
        z(i, f),
        roll(i, f),
        width(i, f),
        a.front ? 1 : 0,
        (a.tone ?? 0) + ((b.tone ?? 0) - (a.tone ?? 0)) * f,
      ]);
    }
  }
  const along = [0];
  for (let i = 1; i < dense.length; i++)
    along.push(
      along[i - 1] +
        Math.hypot(
          dense[i][0] - dense[i - 1][0],
          dense[i][1] - dense[i - 1][1],
          dense[i][2] - dense[i - 1][2],
        ),
    );
  const length = along[along.length - 1],
    count = Math.max(2, Math.round(length / step) + 1);
  const point = new Float32Array(count * 4),
    normal = new Float32Array(count * 4),
    tangent = new Float32Array(count * 4);
  const rolls = new Float32Array(count);
  let j = 0;
  for (let i = 0; i < count; i++) {
    const s = (length * i) / (count - 1);
    while (j < along.length - 2 && along[j + 1] < s) j++;
    const f = Math.min(
      1,
      Math.max(0, (s - along[j]) / (along[j + 1] - along[j] || 1)),
    );
    const p = dense[j],
      q = dense[j + 1];
    const mix = (k: number) => p[k] + (q[k] - p[k]) * f;
    point.set([mix(0), mix(1), mix(2), mix(6)], i * 4);
    rolls[i] = (mix(3) * Math.PI) / 180;
    normal[i * 4 + 3] = mix(4);
    tangent[i * 4 + 3] = p[5];
  }
  soften(tangent, count, Math.round(130 / step));
  for (let i = 0; i < count; i++) {
    const a = Math.max(0, i - 1) * 4,
      b = Math.min(count - 1, i + 1) * 4;
    const t = unit(
      point[b] - point[a],
      point[b + 1] - point[a + 1],
      point[b + 2] - point[a + 2],
    );
    tangent.set(t, i * 4);
    // The bed faces the reader at roll 0 and turns around the direction of
    // travel from there. The page's y points down, which is why `side` is
    // taken as normal × tangent.
    const face = unit(-t[2] * t[0], -t[2] * t[1], 1 - t[2] * t[2]);
    const side = cross(face, t);
    const c = Math.cos(rolls[i]),
      s = Math.sin(rolls[i]);
    normal.set(
      [
        face[0] * c + side[0] * s,
        face[1] * c + side[1] * s,
        face[2] * c + side[2] * s,
      ],
      i * 4,
    );
  }
  return {
    count,
    length,
    park: along[marked],
    holds: held.map((i) => along[i]),
    part: along[parted],
    point,
    normal,
    tangent,
  };
}

/**
 * The layer flag becomes a slope around every change of layer. A half still
 * marks the change itself; the slope lets a shadow fade out before it.
 */
function soften(tangent: Float32Array, count: number, reach: number) {
  const flags = Float32Array.from(
    { length: count },
    (_, i) => tangent[i * 4 + 3],
  );
  const at = (i: number) => flags[Math.min(count - 1, Math.max(0, i))];
  let sum = 0;
  for (let k = -reach; k <= reach; k++) sum += at(k);
  for (let i = 0; i < count; i++) {
    tangent[i * 4 + 3] = sum / (reach * 2 + 1);
    sum += at(i + reach + 1) - at(i - reach);
  }
}

function cross(a: number[], b: number[]): [number, number, number] {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/** Where something riding the rail is, `s` pixels from the start. */
export function railAt(path: RailPath, s: number): RailPlace {
  const { point, normal, tangent, count, length } = path;
  const u = (Math.min(length, Math.max(0, s)) / length) * (count - 1);
  const i = Math.min(count - 2, Math.floor(u)),
    f = u - i,
    a = i * 4,
    b = a + 4;
  const mix = (data: Float32Array, k: number) =>
    data[a + k] + (data[b + k] - data[a + k]) * f;
  return {
    x: mix(point, 0),
    y: mix(point, 1),
    z: mix(point, 2),
    width: mix(normal, 3),
    front: tangent[a + 3] > 0.5,
    tangent: unit(mix(tangent, 0), mix(tangent, 1), mix(tangent, 2)),
    normal: unit(mix(normal, 0), mix(normal, 1), mix(normal, 2)),
  };
}

/**
 * For every sample, the furthest down the page the rail has been so far. The
 * rail may climb and loop; what rides it only ever moves on.
 */
export function deepest(path: RailPath) {
  const reach = new Float32Array(path.count);
  let low = -Infinity;
  for (let i = 0; i < path.count; i++) {
    low = Math.max(low, path.point[i * 4 + 1]);
    reach[i] = low;
  }
  return reach;
}

/** Distance along the rail at which it comes closest to a spot on the page. */
export function closestTo(path: RailPath, x: number, y: number) {
  let best = 0,
    far = Infinity;
  for (let i = 0; i < path.count; i++) {
    const d = Math.hypot(path.point[i * 4] - x, path.point[i * 4 + 1] - y);
    if (d < far) {
      far = d;
      best = i;
    }
  }
  return (best / (path.count - 1)) * path.length;
}

/** Distance at which the rail first comes up in front of the text, or 0. */
export function firstFront(path: RailPath) {
  for (let i = 0; i < path.count; i++)
    if (path.tangent[i * 4 + 3] > 0.5)
      return (i / (path.count - 1)) * path.length;
  return 0;
}

/** Distance along the rail at which it first gets down to `y`. */
export function reachOf(path: RailPath, reach: Float32Array, y: number) {
  let low = 0,
    high = path.count - 1;
  if (y <= reach[0]) return 0;
  if (y >= reach[high]) return path.length;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (reach[middle] < y) low = middle;
    else high = middle;
  }
  const span = reach[high] - reach[low];
  const f = span > 0 ? (y - reach[low]) / span : 1;
  return ((low + f) / (path.count - 1)) * path.length;
}
