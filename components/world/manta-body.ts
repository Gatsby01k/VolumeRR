// Manta as a surface. One span of cross-sections, bent by a pose; the wings
// flap because the spine under them turns, not because a picture is warped.
// Own space: x to the reader's right, y up, z out of the face. Body height ≈ 1.

export type MantaPose = {
  /** Degrees each wing is raised, and how far its tip curls down. */
  liftLeft: number;
  liftRight: number;
  curlLeft: number;
  curlRight: number;
  /** Degrees the wings turn their lining to the front. */
  open: number;
  /** Tail: sideways and downward bend, degrees over its length. */
  tailSide: number;
  tailDrop: number;
  /** Gaze, -1…1 on both axes. */
  lookX: number;
  lookY: number;
  /** 0 is open, 1 is shut. */
  lid: number;
  brow: number;
  smile: number;
};

export const REST: MantaPose = {
  liftLeft: -10,
  liftRight: -10,
  curlLeft: 84,
  curlRight: 84,
  open: 50,
  tailSide: -60,
  tailDrop: 70,
  lookX: 0,
  lookY: 0,
  lid: 0,
  brow: 0,
  smile: 1,
};

const SPAN = 100; // sections from tip to tip
const RING = 60; // points around one section
const TAIL = 44;
const TAIL_RING = 20;
/** Where the red end of the tail begins; it takes the last sections. */
const BULB = 0.84,
  BULB_STEPS = 18;
const HALF_SPAN = 1.62;
/** Sections sit closer together towards the tips, where the outline turns. */
const spread = (k: number) => 1 - Math.pow(1 - k, 1.75);

export const BODY_VERTICES = (SPAN + 1) * RING + (TAIL + 1) * TAIL_RING;
/** Per vertex: position, normal, skin (lining 0…1, shade, tail length, side). */
export const STRIDE = 10;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const RAD = Math.PI / 180;

export function bodyIndices() {
  const out: number[] = [];
  const net = (from: number, rows: number, ring: number) => {
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < ring; j++) {
        const a = from + i * ring + j,
          b = from + i * ring + ((j + 1) % ring);
        out.push(a, b, a + ring, b, b + ring, a + ring);
      }
  };
  net(0, SPAN, RING);
  net((SPAN + 1) * RING, TAIL, TAIL_RING);
  return new Uint16Array(out);
}

/** Length along the tail: round ends need their sections close together. */
const along = (i: number) => {
  const thin = TAIL - BULB_STEPS;
  return i <= thin
    ? (BULB * i) / thin
    : 1 -
        ((1 - BULB) / 2) * (1 + Math.cos((Math.PI * (i - thin)) / BULB_STEPS));
};

/** Outline of a section: x runs 0 (front edge) … 1 (back edge). */
const wing = (x: number) => 1.92 * Math.sqrt(x) * Math.pow(1 - x, 0.92);

// Where each point of the ring sits: back edge, over the top to the front
// edge, and back underneath.
const RING_X = new Float32Array(RING),
  RING_UP = new Float32Array(RING);
for (let j = 0; j < RING; j++) {
  const a = (j / RING) * Math.PI * 2;
  RING_X[j] = Math.pow((1 + Math.cos(a)) / 2, 1.12);
  RING_UP[j] = a < Math.PI ? 1 : -1;
}

type Vec = [number, number, number];

export type MantaBody = ReturnType<typeof createBody>;

export function createBody() {
  const data = new Float32Array(BODY_VERTICES * STRIDE);
  const point = new Float32Array(BODY_VERTICES * 3);
  /** Section frames, for placing the face. */
  const frames: { o: Vec; f: Vec; u: Vec }[] = [];

  const section = (i: number, pose: MantaPose) => {
    const k = (i / SPAN) * 2 - 1;
    return { side: k < 0 ? -1 : 1, s: spread(Math.abs(k)), pose };
  };

  function spine(side: number, pose: MantaPose, steps: number) {
    // Integrates the wing outwards from the middle of the body.
    const lift = side < 0 ? pose.liftLeft : pose.liftRight,
      curl = side < 0 ? pose.curlLeft : pose.curlRight;
    const list: { o: Vec; f: Vec; u: Vec }[] = [];
    let x = 0,
      y = 0,
      z = 0;
    for (let i = 0; i <= steps; i++) {
      const s = spread(i / steps);
      const angle =
        (lift * smooth(0.18, 0.56, s) - curl * smooth(0.42, 1.06, s)) * RAD;
      const open = pose.open * smooth(0.16, 0.72, s) * RAD;
      const a: Vec = [Math.cos(angle) * side, Math.sin(angle), 0];
      const u: Vec = [-Math.sin(angle) * side, Math.cos(angle), 0];
      const c = Math.cos(open),
        n = Math.sin(open);
      list.push({
        o: [x, y, z],
        f: [u[0] * n, u[1] * n, c],
        u: [u[0] * c, u[1] * c, -n],
      });
      const d = HALF_SPAN * (spread(Math.min(1, (i + 1) / steps)) - s);
      x += a[0] * d;
      y += a[1] * d;
      z -= 0;
    }
    return list;
  }

  function shape(pose: MantaPose) {
    const half = SPAN / 2;
    const left = spine(-1, pose, half),
      right = spine(1, pose, half);
    frames.length = 0;
    let p = 0,
      q = 0;
    for (let i = 0; i <= SPAN; i++) {
      const { side, s } = section(i, pose);
      const frame = side < 0 ? left[half - i] : right[i - half];
      frames.push(frame);
      const { o, f, u } = frame;
      // A tall soft head that falls into the wings in a hollow curve. Seen
      // from above: a round front edge, swept wings, a hollow back edge.
      const reach = s * HALF_SPAN;
      const bell = 1 / (1 + Math.pow(reach / 0.47, 3.3)),
        round = Math.sqrt(
          Math.max(0, 1 - Math.pow(Math.max(0, (s - 0.76) / 0.24), 2)),
        );
      const upper = (0.035 + 0.62 * bell) * (0.35 + 0.65 * round),
        lower = (0.022 + 0.4 * bell) * (0.35 + 0.65 * round);
      const nose = 0.5 * (1 - 0.94 * Math.pow(s, 2.5)),
        heel =
          -(0.5 + 0.4 * Math.pow(1 - s, 2.6)) * (1 - 0.94 * Math.pow(s, 2.1));
      const centre = (nose + heel) / 2,
        front = centre + ((nose - heel) / 2) * round,
        back = centre - ((nose - heel) / 2) * round;
      const camber = 0.25 * smooth(0.2, 0.6, s) * (nose - heel) * round;
      for (let j = 0; j < RING; j++) {
        const x = RING_X[j],
          up = RING_UP[j];
        const c = front + (back - front) * x;
        const middle = camber * (4 * x * (1 - x)) - camber * 0.35;
        const rim = 0.03 * Math.sqrt(Math.max(0, 1 - Math.pow(2 * x - 1, 6)));
        const t = up * ((up > 0 ? upper : lower) * wing(x) + rim) + middle;
        point[p++] = o[0] + f[0] * c + u[0] * t;
        point[p++] = o[1] + f[1] * c + u[1] * t;
        point[p++] = o[2] + f[2] * c + u[2] * t;
        // The lining starts softly under the chin and sharply on the wings.
        const chin = 1 - smooth(0.3, 0.52, s);
        const from = 0.045 + 0.005 * chin,
          soft = 0.012 + 0.2 * chin;
        const tip = smooth(0.997, 0.982, s);
        const inside =
          up < 0
            ? smooth(from, from + soft, x) * smooth(0.972, 0.94, x) * tip
            : 0;
        // Folds: where the wing leaves the body less light gets in.
        const fold =
          up < 0 ? 1 - 0.42 * Math.exp(-Math.pow((s - 0.42) / 0.14, 2)) : 1;
        const at = q * STRIDE;
        data[at + 6] = inside;
        data[at + 7] = fold;
        data[at + 8] = -1;
        data[at + 9] = up;
        q++;
      }
    }
    tail(pose, p, q);
    normals();
    return { data, frames };
  }

  function tail(pose: MantaPose, p: number, q: number) {
    let x = 0,
      y = 0.0,
      z = -0.78;
    let yaw = 180,
      pitch = -6;
    for (let i = 0; i <= TAIL; i++) {
      const s = along(i),
        ds = along(Math.min(TAIL, i + 1)) - s;
      const cy = Math.cos(yaw * RAD),
        sy = Math.sin(yaw * RAD),
        cp = Math.cos(pitch * RAD),
        sp = Math.sin(pitch * RAD);
      const d: Vec = [sy * cp, sp, cy * cp];
      const a: Vec = [cy, 0, -sy];
      const b: Vec = [-sy * sp, cp, -cy * sp];
      const bulb =
        s > BULB
          ? Math.sqrt(Math.max(0, 1 - Math.pow((s - 0.92) / 0.08, 2)))
          : 0;
      const r = Math.max(
        (0.115 * Math.pow(1 - s, 1.5) + 0.034) * (1 - smooth(0.83, 0.85, s)),
        0.076 * bulb,
      );
      for (let j = 0; j < TAIL_RING; j++) {
        const g = (j / TAIL_RING) * Math.PI * 2,
          c = Math.cos(g) * r,
          n = Math.sin(g) * r * 0.86;
        point[p++] = x + a[0] * c + b[0] * n;
        point[p++] = y + a[1] * c + b[1] * n;
        point[p++] = z + a[2] * c + b[2] * n;
        const at = q * STRIDE;
        data[at + 6] = smooth(-0.25, -0.6, Math.sin(g));
        data[at + 7] = 1;
        data[at + 8] = s;
        data[at + 9] = 0;
        q++;
      }
      const step = 1.34 * ds;
      x += d[0] * step;
      y += d[1] * step;
      z += d[2] * step;
      yaw += pose.tailSide * ds * (0.5 + s);
      pitch -= pose.tailDrop * ds * (0.35 + 1.3 * s);
    }
  }

  function normals() {
    const net = (from: number, rows: number, ring: number, turn: number) => {
      for (let i = 0; i <= rows; i++) {
        const up = Math.min(rows, i + 1),
          down = Math.max(0, i - 1);
        for (let j = 0; j < ring; j++) {
          const a = (from + i * ring + ((j + 1) % ring)) * 3,
            b = (from + i * ring + ((j + ring - 1) % ring)) * 3,
            c = (from + up * ring + j) * 3,
            d = (from + down * ring + j) * 3;
          const e0 = point[a] - point[b],
            e1 = point[a + 1] - point[b + 1],
            e2 = point[a + 2] - point[b + 2],
            g0 = point[c] - point[d],
            g1 = point[c + 1] - point[d + 1],
            g2 = point[c + 2] - point[d + 2];
          const n0 = (e1 * g2 - e2 * g1) * turn,
            n1 = (e2 * g0 - e0 * g2) * turn,
            n2 = (e0 * g1 - e1 * g0) * turn;
          const l = Math.hypot(n0, n1, n2) || 1;
          const v = from + i * ring + j,
            at = v * STRIDE;
          data[at] = point[v * 3];
          data[at + 1] = point[v * 3 + 1];
          data[at + 2] = point[v * 3 + 2];
          data[at + 3] = n0 / l;
          data[at + 4] = n1 / l;
          data[at + 5] = n2 / l;
        }
      }
    };
    net(0, SPAN, RING, 1);
    net((SPAN + 1) * RING, TAIL, TAIL_RING, 1);
  }

  /** A spot on the skin: `k` across (-1…1), `j` around (0…1). */
  function spot(k: number, j: number, lift = 0) {
    const m = 1 - Math.pow(1 - Math.min(1, Math.abs(k)), 1 / 1.75);
    const u = Math.min(
        SPAN - 0.001,
        Math.max(0, ((Math.sign(k) * m + 1) / 2) * SPAN),
      ),
      w = (((j % 1) + 1) % 1) * RING;
    const i = Math.floor(u),
      n = Math.floor(w),
      f = u - i,
      g = w - n;
    const mix = (c: number) => {
      const at = (row: number, col: number) =>
        data[((i + row) * RING + ((n + col) % RING)) * STRIDE + c];
      return (
        (at(0, 0) * (1 - f) + at(1, 0) * f) * (1 - g) +
        (at(0, 1) * (1 - f) + at(1, 1) * f) * g
      );
    };
    const normal: Vec = [mix(3), mix(4), mix(5)];
    const l = Math.hypot(...normal) || 1;
    normal[0] /= l;
    normal[1] /= l;
    normal[2] /= l;
    return {
      at: [
        mix(0) + normal[0] * lift,
        mix(1) + normal[1] * lift,
        mix(2) + normal[2] * lift,
      ] as Vec,
      normal,
    };
  }

  return { shape, spot, data };
}
