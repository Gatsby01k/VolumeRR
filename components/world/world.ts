// The world of the page: one rail from the first screen to the last, the
// payment that rides it, the phone it came from and Manta who leads the way.
//
// It is drawn on two canvases, one under the text and one above it. Both lie
// in the page and are moved along with the scroll, so the rail stays glued to
// the words it passes between.
import { compiled, openContext, release, type GL } from "../gl/core";
import { createManta, rotation, type MantaPlace } from "./manta-gl";
import { REST, type MantaPose } from "./manta-body";
import { deepest, layRail, railAt, reachOf, type RailPath } from "./path";
import { createRails, type Curve, type Flat } from "./rail-gl";
import { knotsFrom, NARROW, type Box, type Stop } from "./route";
import { BANDS, createShade } from "./shade";
import { createSlabs, type SlabPlace } from "./slab-gl";
import { EYE } from "./studio";

export type Signal =
  | "waiting"
  | "approving"
  | "paid"
  | "declined"
  | "unknown"
  | "closed";

export type WorldSetup = {
  root: HTMLElement;
  back: HTMLCanvasElement;
  front: HTMLCanvasElement;
  /** The live screen of the phone, laid on the drawn glass. */
  screen: HTMLElement | null;
  route: (width: number) => Stop[];
  still: boolean;
  manta: boolean;
  label: Label;
  signal: Signal;
};
export type Label = { amount: string; currency: string };

export type World = {
  label: (next: Label) => void;
  signal: (next: Signal) => void;
  still: (next: boolean) => void;
  manta: (next: boolean) => void;
  /** Nothing is drawn while something else covers the page. */
  rest: (next: boolean) => void;
  dispose: () => void;
};

type Slabs = ReturnType<typeof createSlabs>;
type Slab = ReturnType<Slabs["build"]>;
type Layer = {
  canvas: HTMLCanvasElement;
  gl: GL;
  rails: ReturnType<typeof createRails>;
  curve: Curve;
  shade: ReturnType<typeof createShade>;
  slabs: Slabs;
  parcel: Slab;
  phone: Slab | null;
  manta: ReturnType<typeof createManta> | null;
  /** Manta's outline alone, for her shadow under the text. */
  ghost: ReturnType<typeof createManta> | null;
  front: boolean;
};

const LIGHT: [number, number, number] = [-0.33, -0.52, 0.79];
const PAGE = { back: -130, front: 0 };
const PHONE: [number, number, number, number] = [304, 624, 30, 56];
const PARCEL: [number, number, number, number] = [126, 64, 22, 20];
/** The screen sits just above the glass. */
const GLASS = 15.6;
const STEPS = [2, 1.6, 1.3, 1];

const LAMPS: Record<Signal, [number, number, number]> = {
  waiting: [1, 0.98, 0.9],
  approving: [1, 0.98, 0.9],
  paid: [0.62, 1, 0],
  declined: [1, 0.03, 0.02],
  unknown: [1, 0.98, 0.9],
  closed: [0.5, 0.56, 0.58],
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, f: number) => a + (b - a) * f;
const ease = (f: number) => f * f * (3 - 2 * f);

/** A value pulled towards its target without overshooting. */
function follow(value: number, target: number, rate: number, delta: number) {
  return target + (value - target) * Math.exp(-rate * delta);
}

type Perch = {
  x: number;
  y: number;
  size: number;
  turn: number;
  tone: number;
};
type Stand = {
  x: number;
  y: number;
  scale: number;
  tone: number;
  turn: number;
};

export async function createWorld(setup: WorldSetup): Promise<World> {
  const { root, screen } = setup;
  let { still } = setup,
    showManta = setup.manta,
    label = setup.label,
    signal = setup.signal;

  const layers: Layer[] = [];
  const dispose = () => {
    for (const layer of layers) {
      layer.curve.dispose();
      layer.rails.dispose();
      layer.shade.dispose();
      layer.parcel.dispose();
      layer.phone?.dispose();
      layer.slabs.dispose();
      layer.manta?.dispose();
      layer.ghost?.dispose();
      layer.gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
  };
  for (const canvas of [setup.back, setup.front]) {
    const gl = openContext(canvas, { depth: true });
    if (!gl) {
      dispose();
      throw new Error("WebGL2 unavailable");
    }
    const front = canvas === setup.front;
    const rails = createRails(gl),
      slabs = createSlabs(gl);
    layers.push({
      canvas,
      gl,
      rails,
      curve: rails.curve(),
      shade: createShade(gl),
      slabs,
      parcel: slabs.build(PARCEL, 6, 1),
      phone: front ? null : slabs.build(PHONE, 9, 0),
      manta: front ? createManta(gl) : null,
      ghost: front ? null : createManta(gl, true),
      front,
    });
  }
  await compiled();

  /* ---------- What the page looks like ---------- */

  let path: RailPath | null = null,
    reach = new Float32Array(0);
  let width = 0,
    tall = 0,
    offset = 0,
    room = 0,
    scale = 1;
  let perches: Perch[] = [],
    stands: Stand[] = [];
  let bands: { top: number; tone: number }[] = [];
  const home = { left: 0, top: 0 };

  function measure() {
    const outer = root.getBoundingClientRect();
    offset = outer.top + window.scrollY;
    width = outer.width;
    tall = outer.height;
    // The toolbar of a phone comes and goes; the canvas keeps the larger size.
    room = Math.max(
      window.innerHeight,
      Math.abs(room - window.innerHeight) < 140 ? room : 0,
    );
    // A low window gets a thinner rail; the headline leaves it that much room.
    scale =
      width < NARROW
        ? clamp(width / 780, 0.56, 1)
        : clamp(Math.min(width / 1440, window.innerHeight / 780), 0.68, 1.5);
    const boxes = new Map<string, Box>();
    const tones: typeof bands = [];
    const toneOf = (element: Element) => {
      const place = element.closest(".paper,.lime,.dark");
      if (place?.classList.contains("paper")) return 1;
      return place?.classList.contains("lime") ? 0.72 : 0;
    };
    root.querySelectorAll<HTMLElement>("[data-rail]").forEach((element) => {
      const box = element.getBoundingClientRect();
      const tone = toneOf(element);
      boxes.set(element.dataset.rail!, {
        left: box.left - outer.left,
        top: box.top - outer.top,
        width: box.width,
        height: box.height,
        tone,
      });
      if (box.width > width * 0.98)
        tones.push({ top: box.top - outer.top, tone });
    });
    bands = tones.sort((a, b) => a.top - b.top);
    perches = [...root.querySelectorAll<HTMLElement>("[data-perch]")]
      .map((element) => {
        const box = element.getBoundingClientRect();
        return {
          x: box.left - outer.left + box.width / 2,
          y: box.top - outer.top + box.height / 2,
          size: box.height,
          turn: Number(element.dataset.perch) || 0,
          tone: toneOf(element),
        };
      })
      .filter((perch) => perch.size > 0)
      .sort((a, b) => a.y - b.y);
    stands = [...root.querySelectorAll<HTMLElement>("[data-stand]")]
      .map((element) => {
        const box = element.getBoundingClientRect();
        return {
          x: box.left - outer.left + box.width / 2,
          y: box.top - outer.top + box.height / 2,
          scale: box.height / PHONE[1],
          tone: toneOf(element),
          turn: Number(element.dataset.stand) || 0,
        };
      })
      .filter((stand) => stand.scale > 0)
      .sort((a, b) => a.y - b.y);
    words.fill(0);
    [...root.querySelectorAll<HTMLElement>("h1 [data-rail]")]
      .slice(0, 4)
      .forEach((element, i) => {
        const box = boxes.get(element.dataset.rail!)!;
        const { left, top } = box;
        words.set([left, top, left + box.width, top + box.height], i * 4);
      });
    if (screen?.parentElement) {
      const box = screen.parentElement.getBoundingClientRect();
      home.left = box.left - outer.left;
      home.top = box.top - outer.top;
    }
    const knots = knotsFrom(setup.route(width), boxes, scale);
    if (knots.length > 3) {
      path = layRail(knots, 9);
      reach = deepest(path);
      for (const layer of layers) layer.curve.lay(path);
    }
  }

  /* ---------- What is moving ---------- */

  const view = new Float32Array(4),
    focus = new Float32Array(2),
    loads = new Float32Array(8),
    run = new Float32Array(3),
    words = new Float32Array(16),
    turn = new Float32Array(9);
  const from8 = new Float32Array(BANDS);
  const tints = {
    under: { from: from8, tint: new Float32Array(BANDS * 4) },
    over: { from: from8, tint: new Float32Array(BANDS * 4) },
  };
  const pointer = { x: 0, y: 0, gone: true };
  const phone = { yaw: 0, pitch: 0 };
  const manta = {
    x: 0,
    y: 0,
    z: 150,
    vx: 0,
    vy: 0,
    size: 168,
    turn: 0,
    tone: 0,
    set: false,
    joy: 0,
    sulk: 0,
    doubt: 0,
    spin: 0,
    lookX: 0,
    lookY: 0,
    blink: 2.4,
  };
  const pose: MantaPose = { ...REST };
  let head = 0,
    parcel = -1,
    parcelShown = 0,
    lamp = 0,
    pulse = { from: -1, at: 0 },
    begun = 0,
    clock = 0,
    previous = 0,
    frame = 0,
    quality = 0,
    seen = 0,
    late = 0,
    gone = false,
    near = true,
    resting = false,
    dirty = true;

  const scrolled = () => window.scrollY - offset;

  function fit() {
    const over = Math.round(room * 0.16);
    const cap = Math.min(width > 1100 ? 1.75 : 2, STEPS[quality]);
    const ratio = Math.min(window.devicePixelRatio || 1, cap);
    const high = Math.min(room + over * 2, Math.max(1, Math.floor(tall)));
    for (const { canvas } of layers) {
      const w = Math.max(1, Math.round(width * ratio)),
        h = Math.max(1, Math.round(high * ratio));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${high}px`;
      }
    }
    const top = clamp(scrolled() - over, 0, Math.max(0, tall - high));
    // Whole device pixels: the page's text and the rail move alike.
    const at = Math.round(top * ratio) / ratio;
    view.set([0, at, width, high]);
    focus.set([width / 2, scrolled() + room / 2]);
    return ratio;
  }

  // Text stays readable where something hangs over it: its shadow falls mostly
  // on the page behind the words and only lightly on the words themselves.
  function lay(n: number, tone: number) {
    const [r, g, b, a] =
      tone > 0.9
        ? [0.07, 0.075, 0.05, 0.46]
        : tone > 0.3
          ? [0.13, 0.17, 0, 0.62]
          : [0, 0, 0, 0.78];
    tints.under.tint.set([r, g, b, a], n * 4);
    tints.over.tint.set([r, g, b, a * 0.3], n * 4);
  }
  function shadows() {
    const high = view[3];
    let n = 0;
    for (const band of bands) {
      const from = (band.top - view[1]) / high;
      if (from > 1 || n >= BANDS) break;
      // A band above the view only counts when it is the last one there.
      if (from <= 0) n = 0;
      from8[n] = from;
      lay(n, band.tone);
      n++;
    }
    for (; n < BANDS; n++) {
      from8[n] = 9;
      if (n === 0) lay(0, 0);
    }
  }

  function movePhone(
    delta: number,
  ): (SlabPlace & { scale: number; tone: number }) | null {
    if (!stands.length) return null;
    // Between two stands the phone travels as the reader does.
    const middle = scrolled() + room / 2;
    let i = 0;
    while (i < stands.length - 1 && stands[i + 1].y < middle) i++;
    const a = stands[i],
      b = stands[Math.min(i + 1, stands.length - 1)];
    const f = b.y > a.y ? ease(clamp((middle - a.y) / (b.y - a.y))) : 0;
    const quick = still ? 1e3 : 5;
    phone.yaw = follow(
      phone.yaw,
      pointer.gone ? 0 : pointer.x * 7,
      quick,
      delta,
    );
    phone.pitch = follow(
      phone.pitch,
      pointer.gone ? 0 : pointer.y * -5,
      quick,
      delta,
    );
    const side = mix(a.turn, b.turn, f);
    return {
      x: mix(a.x, b.x, f),
      y: mix(a.y, b.y, f),
      z: 60 * scale,
      yaw: side * 18 + phone.yaw,
      pitch: 7 + phone.pitch,
      roll: side * -4,
      scale: mix(a.scale, b.scale, f),
      tone: mix(a.tone, b.tone, f),
    };
  }

  /** Lays the live screen on the drawn glass. */
  function mount(place: SlabPlace & { scale: number }) {
    if (!screen) return;
    rotation(turn, place);
    const w = screen.offsetWidth,
      h = screen.offsetHeight,
      k = place.scale;
    const X = [turn[0] * k, turn[1] * k, turn[2] * k],
      Y = [-turn[3] * k, -turn[4] * k, -turn[5] * k],
      Z = [turn[6] * k, turn[7] * k, turn[8] * k];
    const at = [place.x, place.y, place.z].map(
      (c, i) => c - (X[i] * w) / 2 - (Y[i] * h) / 2 + Z[i] * GLASS,
    );
    const column = (v: number[], o: number) => {
      const w = o - v[2] / EYE;
      return [
        v[0] - (focus[0] * v[2]) / EYE - home.left * w,
        v[1] - (focus[1] * v[2]) / EYE - home.top * w,
        0,
        w,
      ].map((n) => n.toFixed(6));
    };
    screen.style.transform = `matrix3d(${[
      ...column(X, 0),
      ...column(Y, 0),
      0,
      0,
      1,
      0,
      ...column(at, 1),
    ].join(",")})`;
  }

  function moveManta(delta: number): MantaPlace | null {
    if (!perches.length || !showManta) return null;
    const middle = scrolled() + room * 0.5;
    let best = perches[0];
    for (const perch of perches)
      if (Math.abs(perch.y - middle) < Math.abs(best.y - middle)) best = perch;
    if (!manta.set || still) {
      Object.assign(manta, {
        x: best.x,
        y: best.y,
        vx: 0,
        vy: 0,
        size: best.size,
        turn: best.turn,
        tone: best.tone,
        set: true,
      });
    }
    // A spring with a speed limit: far flights take longer but never drag.
    const pull = 16,
      drag = 7.4;
    const far = Math.hypot(best.x - manta.x, best.y - manta.y);
    if (far > room * 1.6) {
      // Out of sight anyway: come in over the edge of the screen.
      // A perch beside the page is where nobody sees her arrive.
      const from = best.y > manta.y ? -1 : 1,
        beside = best.x < 0 || best.x > width;
      manta.x = beside ? best.x : best.x + from * width * 0.3;
      manta.y = beside
        ? best.y
        : scrolled() + room / 2 + from * (room / 2 + best.size * 0.8);
    }
    const steps = Math.max(1, Math.ceil(delta / 0.017));
    for (let i = 0; i < steps; i++) {
      const dt = delta / steps;
      manta.vx += ((best.x - manta.x) * pull - manta.vx * drag) * dt;
      manta.vy += ((best.y - manta.y) * pull - manta.vy * drag) * dt;
      manta.x += manta.vx * dt;
      manta.y += manta.vy * dt;
    }
    manta.size = follow(manta.size, best.size, 3, delta);
    manta.turn = follow(manta.turn, best.turn, 3, delta);
    manta.tone = follow(manta.tone, best.tone, 3, delta);
    const speed = Math.hypot(manta.vx, manta.vy),
      flight = clamp(speed / 900);

    manta.joy = follow(manta.joy, 0, 0.55, delta);
    manta.sulk = follow(manta.sulk, signal === "declined" ? 1 : 0, 2.4, delta);
    manta.doubt = follow(manta.doubt, signal === "unknown" ? 1 : 0, 2.4, delta);
    manta.spin = Math.max(0, manta.spin - delta / 1.05);

    // Wings: slow while hovering, strong in flight and when she is glad.
    const beat = Math.sin(clock * mix(1.5, 1.5, flight) + 0.4),
      stroke = Math.sin(clock * 7.2);
    const lively = clamp(flight + manta.joy * 0.8);
    const flap = still ? 0 : mix(beat * 7, stroke * 24, lively);
    const lean = clamp(manta.vx / 1300, -1, 1);
    pose.liftLeft = 8 + flap + lean * 9;
    pose.liftRight = 20 + flap - lean * 9;
    pose.curlLeft = 80 - flap * 0.7;
    pose.curlRight = 66 - flap * 0.7;
    pose.open = 56;
    pose.tailSide = -60 + (still ? 0 : Math.sin(clock * 1.1) * 14) - lean * 30;
    pose.tailDrop = 70;
    // She watches the pointer; without one, the payment.
    const box = { x: focus[0], y: focus[1] };
    let toX = pointer.gone ? 0.35 : box.x + pointer.x * width * 0.5 - manta.x,
      toY = pointer.gone ? 0.4 : box.y + pointer.y * room * 0.5 - manta.y;
    if (pointer.gone && path && parcel >= 0) {
      const place = railAt(path, parcel);
      toX = place.x - manta.x;
      toY = place.y - manta.y;
    }
    const reachy = Math.hypot(toX, toY) || 1;
    const attention = clamp(reachy / 260);
    if (manta.doubt > 0.05)
      toX =
        Math.sin(clock * 1.7) * reachy * manta.doubt + toX * (1 - manta.doubt);
    manta.lookX = follow(
      manta.lookX,
      (toX / reachy) * attention,
      still ? 1e3 : 6,
      delta,
    );
    manta.lookY = follow(
      manta.lookY,
      (-toY / reachy) * attention,
      still ? 1e3 : 6,
      delta,
    );
    pose.lookX = clamp(manta.lookX, -1, 1);
    pose.lookY = clamp(manta.lookY, -1, 1);
    manta.blink -= delta;
    if (manta.blink < -0.16) manta.blink = 2.2 + ((clock * 7.31) % 3.4);
    const blink =
      manta.blink < 0 ? Math.sin((-manta.blink / 0.16) * Math.PI) : 0;
    pose.lid = clamp(
      0.05 + manta.sulk * 0.28 + manta.doubt * 0.12 + (still ? 0 : blink),
    );
    pose.brow = manta.joy * 1.2 - manta.sulk * 0.9 + manta.doubt * 0.7;
    pose.smile = 1 + manta.joy * 0.7 - manta.sulk * 1.9 - manta.doubt * 0.8;
    const spin = ease(manta.spin) * 360;
    const bob = still ? 0 : Math.sin(clock * 1.25) * 7;
    return {
      x: manta.x,
      y: manta.y + bob,
      z: (130 + flight * 120) * scale,
      size: manta.size * 0.62,
      yaw:
        -22 + manta.turn * 40 + lean * 26 + (pointer.gone ? 0 : pointer.x * 10),
      pitch:
        13 -
        clamp(manta.vy / 1500, -1, 1) * 16 +
        (pointer.gone ? 0 : pointer.y * -6),
      roll: 11 - manta.turn * 20 - lean * 20 + spin,
    };
  }

  function movePayment(delta: number) {
    if (!path) return;
    // The end of the rail stays a step ahead of the reader.
    const ahead = scrolled() + room * 1.02;
    const goal =
      ahead > tall - room * 0.35
        ? path.length
        : reachOf(path, reach, ahead) + 260 * scale;
    if (still) head = path.length;
    else {
      const next = follow(head, Math.min(goal, path.length), 3.4, delta);
      const most = 5200 * scale * delta;
      head =
        Math.abs(goal - head) > 9000
          ? goal
          : head + clamp(next - head, -most, most);
      head = Math.min(head, path.length);
    }
    // On the first screen the payment rests at its mark, then goes along.
    const along = reachOf(path, reach, scrolled() + room * 0.6);
    const place = Math.min(
      path.park
        ? mix(
            path.park,
            Math.max(path.park, along),
            ease(clamp(scrolled() / (room * 0.55))),
          )
        : along,
      path.length - 150 * scale,
    );
    if (parcel < 0 || still) parcel = still ? place : 0;
    const next = follow(parcel, place, 4.2, delta);
    const most = 3400 * scale * delta;
    parcel =
      Math.abs(place - parcel) > 7000
        ? place
        : parcel + clamp(next - parcel, -most, most);
    parcel = Math.min(parcel, Math.max(0, head - 190 * scale));
    parcelShown = still
      ? 1
      : follow(parcelShown, head > 420 * scale ? 1 : 0, 6, delta);
    const half = (PARCEL[0] / 2) * scale;
    loads.set([parcel, parcelShown > 0.5 ? half : 0]);
    run[0] = clock * 250;
    pulse.at += delta;
    const life = pulse.from >= 0 ? clamp(1 - pulse.at / 2.6) : 0;
    run[1] = pulse.from + pulse.at * 2300 * scale;
    run[2] = life;
    const beat = 0.5 + 0.5 * Math.sin(clock * 4.2);
    const want =
      signal === "waiting" || signal === "approving"
        ? 0.35 + beat * 0.6
        : signal === "unknown"
          ? beat * 0.45
          : signal === "closed"
            ? 0.12
            : 1;
    lamp = still ? want : follow(lamp, want, 12, delta);
  }

  /* ---------- Drawing ---------- */

  function paint(delta: number) {
    const ratio = fit();
    movePayment(delta);
    const phonePlace = movePhone(delta),
      mantaPlace = moveManta(delta);
    shadows();
    if (phonePlace) mount(phonePlace);
    const from = view[1] - 260,
      to = view[1] + view[3] + 260;
    const rider = path ? railAt(path, parcel) : null;
    // The parcel is drawn in the layer of the rail it stands on, and in both
    // while it crosses from one to the other.
    const half = (PARCEL[0] / 2) * scale;
    const ends = path
      ? [railAt(path, parcel - half).front, railAt(path, parcel + half).front]
      : [false, false];
    let ride: { place: SlabPlace; turn: Float32Array } | null = null;
    if (rider && parcelShown > 0.02) {
      const n = rider.normal,
        t = rider.tangent,
        b = [
          n[1] * t[2] - n[2] * t[1],
          n[2] * t[0] - n[0] * t[2],
          n[0] * t[1] - n[1] * t[0],
        ];
      const way = t[0] < 0 ? -1 : 1,
        up = 13 * scale;
      ride = {
        place: {
          x: rider.x + n[0] * up,
          y: rider.y + n[1] * up,
          z: rider.z + n[2] * up,
          yaw: 0,
          pitch: 0,
          roll: 0,
        },
        turn: new Float32Array([
          t[0] * way,
          t[1] * way,
          t[2] * way,
          b[0] * way,
          b[1] * way,
          b[2] * way,
          n[0],
          n[1],
          n[2],
        ]),
      };
    }
    const tone =
      rider && path
        ? path.point[
            Math.min(
              path.count - 1,
              Math.round((parcel / path.length) * (path.count - 1)),
            ) *
              4 +
              3
          ]
        : 0;
    if (mantaPlace)
      for (const layer of layers) (layer.manta ?? layer.ghost)!.pose(pose);

    for (const layer of layers) {
      const { gl, canvas, front } = layer;
      canvas.style.transform = `translate3d(0,${view[1]}px,0)`;
      const objects = (flat?: Flat, above = front) => {
        layer.rails.draw(layer.curve, {
          view,
          focus,
          head,
          tail: 0,
          front: above,
          from,
          to,
          loads,
          run,
          words,
          flat,
          fade: front,
        });
        if (
          layer.phone &&
          !above &&
          phonePlace &&
          phonePlace.y > from - 400 &&
          phonePlace.y < to + 400
        )
          layer.phone.draw({
            view,
            focus,
            tone: phonePlace.tone,
            place: phonePlace,
            scale: phonePlace.scale,
            flat,
          });
        if (ride && (ends[0] === above || ends[1] === above))
          layer.parcel.draw({
            view,
            focus,
            tone,
            ...ride,
            scale: scale * parcelShown,
            lamp: [...LAMPS[signal], lamp],
            flat,
          });
        if (
          layer.manta &&
          mantaPlace &&
          mantaPlace.y > from - 300 &&
          mantaPlace.y < to + 300
        )
          layer.manta.draw({
            view,
            focus,
            tone: manta.tone,
            place: mantaPlace,
            rim: mix(0.32, 0.14, manta.tone),
            flat,
          });
      };
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      layer.shade.cast(
        canvas,
        6 * ratio,
        front ? tints.over : tints.under,
        () => {
          if (!front) objects({ light: LIGHT, page: PAGE.back }, false);
          objects({ light: LIGHT, page: PAGE.front }, true);
          if (!front && mantaPlace)
            layer.ghost?.draw({
              view,
              focus,
              tone: 0,
              place: mantaPlace,
              flat: { light: LIGHT, page: PAGE.front },
            });
        },
      );
      gl.enable(gl.DEPTH_TEST);
      objects();
    }
  }

  function print() {
    const picture = document.createElement("canvas");
    picture.width = 512;
    picture.height = Math.round((512 * PARCEL[1]) / PARCEL[0]);
    const pen = picture.getContext("2d");
    if (!pen) return;
    const face = getComputedStyle(root).getPropertyValue(
      "--font-display-latin",
    );
    pen.textAlign = "left";
    pen.textBaseline = "alphabetic";
    const wide = 512 - 176;
    let size = 132;
    pen.font = `800 ${size}px ${face || "sans-serif"}`;
    const needed = pen.measureText(label.amount).width;
    if (needed > wide) size *= wide / needed;
    pen.font = `800 ${size}px ${face || "sans-serif"}`;
    pen.fillText(label.amount, 44, 138);
    pen.font = `700 54px ${face || "sans-serif"}`;
    pen.fillText(label.currency, 46, 214);
    for (const layer of layers) layer.slabs.print(picture);
  }

  function tick(now: number) {
    frame = 0;
    if (gone) return;
    const delta = previous ? Math.min(0.05, (now - previous) / 1000) : 0.016;
    if (previous && !still) {
      seen++;
      if (now - previous > 25) late++;
      if (seen === 60) {
        if (late > 24 && quality < STEPS.length - 1) quality++;
        seen = late = 0;
      }
    }
    previous = now;
    if (dirty) {
      dirty = false;
      measure();
    }
    if (!begun) begun = now;
    clock += still ? 0 : delta;
    paint(delta);
    if (!still) next();
  }
  const next = () => {
    if (!frame && !gone && near && !resting && !document.hidden)
      frame = requestAnimationFrame(tick);
  };
  const wake = () => {
    previous = 0;
    next();
  };

  /* ---------- Listening ---------- */

  const onScroll = () => still && next();
  const onPointer = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    pointer.gone = false;
    pointer.x = clamp((event.clientX / window.innerWidth) * 2 - 1, -1, 1);
    pointer.y = clamp((event.clientY / window.innerHeight) * 2 - 1, -1, 1);
  };
  const onLeave = () => (pointer.gone = true);
  const resized = new ResizeObserver(() => {
    dirty = true;
    next();
  });
  const watcher = new IntersectionObserver(
    ([entry]) => {
      near = entry.isIntersecting;
      wake();
    },
    { rootMargin: "20% 0px" },
  );
  resized.observe(root);
  watcher.observe(root);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", wake);
  window.addEventListener("pointermove", onPointer, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  document.addEventListener("visibilitychange", wake);

  await document.fonts.ready;
  print();
  measure();
  dirty = false;
  paint(0.016);
  next();

  return {
    label(nextLabel) {
      label = nextLabel;
      print();
      next();
    },
    signal(nextSignal) {
      if (nextSignal === signal) return;
      signal = nextSignal;
      if (signal === "paid" && !still) {
        manta.joy = 1;
        manta.spin = 1;
        pulse = { from: 0, at: 0 };
      }
      next();
    },
    still(value) {
      still = value;
      wake();
    },
    manta(value) {
      showManta = value;
      manta.set = false;
      next();
    },
    rest(value) {
      resting = value;
      wake();
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(frame);
      resized.disconnect();
      watcher.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", wake);
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", wake);
      release(setup.back, dispose);
    },
  };
}
