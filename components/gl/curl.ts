// Geometry of the cover: a sheet lifted by its bottom right corner and rolled
// back over itself. CSS pixels, y points down. Pure maths, no DOM, no GL.

export type Point = [number, number];
export type CurlPose = {
  /** How far the roll has travelled in from the corner. */
  depth: number;
  /** Direction towards the corner, radians from the x axis. */
  angle: number;
  /** Radius of the roll. */
  radius: number;
  /** How far the sheet turns before it runs straight, radians. */
  turn: number;
};
export type Curl = CurlPose & {
  width: number;
  height: number;
  /** Unit vector towards the corner. */
  n: Point;
  /** Distance along n where the sheet leaves the page. */
  fold: number;
  /** Range along the roll that has any lifted sheet. */
  tMin: number;
  tMax: number;
  /** Position of the corner along the roll. */
  tCorner: number;
};

export const EYE = 1900;
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (x: number) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};

function clipRect(
  width: number,
  height: number,
  n: Point,
  fold: number,
  keepCorner: boolean,
): Point[] {
  const corners: Point[] = [
    [0, 0],
    [width, 0],
    [width, height],
    [0, height],
  ];
  const side = (p: Point) =>
    (p[0] * n[0] + p[1] * n[1] - fold) * (keepCorner ? 1 : -1);
  const out: Point[] = [];
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % 4];
    const da = side(a),
      db = side(b);
    if (da >= 0) out.push(a);
    if (da >= 0 !== db >= 0) {
      const k = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
    }
  });
  return out;
}

export function solveCurl(width: number, height: number, pose: CurlPose): Curl {
  const n: Point = [Math.cos(pose.angle), Math.sin(pose.angle)];
  const fold = width * n[0] + height * n[1] - pose.depth;
  const along = (p: Point) => p[0] * n[1] - p[1] * n[0];
  const lifted = clipRect(width, height, n, fold, true).map(along);
  const tCorner = along([width, height]);
  return {
    ...pose,
    width,
    height,
    n,
    fold,
    tMin: lifted.length ? Math.min(...lifted) : tCorner,
    tMax: lifted.length ? Math.max(...lifted) : tCorner,
    tCorner,
  };
}

/** The part of the page that still lies flat. */
export function flatPolygon(curl: Curl): Point[] {
  return clipRect(curl.width, curl.height, curl.n, curl.fold, false);
}

export type Cloth = {
  ripple: number;
  phase: number;
  drag: number;
  grip: number;
};
export const stillCloth: Cloth = { ripple: 5, phase: 0.6, drag: 22, grip: 1 };

/** Detail (hem, engraving, folds) scales with the size of the page. */
export function unitOf(width: number, height: number) {
  return Math.max(0.62, Math.min(1.5, Math.hypot(width, height) / 1700));
}

/** Where the lifted corner is on screen, including cloth and perspective. */
export function cornerOnScreen(curl: Curl, cloth: Cloth = stillCloth): Point {
  const { width, height, n, fold, depth, turn, tCorner } = curl;
  const radius = curl.radius * mix(0.42, 1, smooth(depth / (3 * curl.radius)));
  const theta = Math.min(depth / radius, turn);
  const rest = Math.max(0, depth - radius * turn);
  const free = rest / (rest + 160);
  const s = fold + radius * Math.sin(theta) + rest * Math.cos(turn);
  const wave =
    Math.sin(tCorner * 0.0105 + rest * 0.006 - cloth.phase) +
    0.45 * Math.sin(tCorner * 0.021 - rest * 0.011 - cloth.phase * 1.7 + 1.3);
  const z =
    radius * (1 - Math.cos(theta)) +
    rest * Math.sin(turn) +
    free * cloth.ripple * wave +
    free * free * cloth.drag +
    free * cloth.grip * unitOf(width, height) * 22;
  const x = s * n[0] + tCorner * n[1],
    y = s * n[1] - tCorner * n[0];
  const k = EYE / (EYE - z);
  return [width / 2 + (x - width / 2) * k, height / 2 + (y - height / 2) * k];
}

/** 0 = corner held open, 1 = the whole cover has left the page. */
export function peel(
  progress: number,
  width: number,
  height: number,
  opened = 1,
): CurlPose {
  const p = clamp(progress);
  const portrait = clamp((height / width - 0.8) / 0.9);
  const diagonal = Math.hypot(width, height);
  const angle = mix(
    mix(0.89, 0.98, portrait),
    mix(0.66, 1.18, portrait),
    smooth(p * 1.15),
  );
  const rest = diagonal * mix(0.243, 0.25, portrait) * opened;
  const radius = mix(rest * 0.165, diagonal * 0.1, smooth(p * 1.5));
  const across = width * Math.cos(angle) + height * Math.sin(angle);
  const end = across + radius * 1.6;
  return {
    depth: mix(rest, end, p),
    angle,
    radius: Math.max(1, radius),
    turn: mix(2.98, 2.86, smooth(p * 2)),
  };
}

/** The cover follows a hand that holds its corner at a point on the page. */
export function pulledTo(
  point: Point,
  width: number,
  height: number,
): CurlPose {
  const dx = Math.max(30, width - point[0]),
    dy = Math.max(30, height - point[1]);
  const reach = Math.hypot(dx, dy);
  const angle = clamp(Math.atan2(dy, dx), 0.42, 1.28);
  const radius = Math.max(
    14,
    Math.min(Math.hypot(width, height) * 0.085, reach * 0.14),
  );
  const turn = 2.96;
  return {
    depth: Math.max(radius * 2, (reach + radius * (turn - Math.sin(turn))) / 2),
    angle,
    radius,
    turn,
  };
}

export function blendPose(a: CurlPose, b: CurlPose, t: number): CurlPose {
  if (t <= 0) return a;
  return {
    depth: mix(a.depth, b.depth, t),
    angle: mix(a.angle, b.angle, t),
    radius: mix(a.radius, b.radius, t),
    turn: mix(a.turn, b.turn, t),
  };
}
