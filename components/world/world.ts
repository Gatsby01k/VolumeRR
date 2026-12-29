// The world of the page: one rail from the first screen to the last, the
// payment that rides it, the phone it came from and Manta who leads the way.
//
// It is drawn on two canvases, one under the text and one above it. Both lie
// in the page and are moved along with the scroll, so the rail stays glued to
// the words it passes between.
import { compiled, openContext, release, type GL } from "../gl/core";
import { createMood, live } from "./life";
import { createManta, rotation, type MantaPlace } from "./manta-gl";
import { createBody, REST, type MantaPose } from "./manta-body";
import { clamp, createSteps, ease, follow, mix } from "./motion";
import {
  closestTo,
  deepest,
  firstFront,
  layRail,
  railAt,
  reachOf,
  type RailPath,
  type RailPlace,
} from "./path";
import { createRails, type Curve, type Flat } from "./rail-gl";
import { knotsFrom, NARROW, type Box, type Stop } from "./route";
import { BANDS, createShade } from "./shade";
import { createSlabs, type SlabPlace } from "./slab-gl";
import { EYE } from "./studio";

export type Signal =
  | "waiting"
  | "approving"
  /** The customer has said yes, the processor has not confirmed it yet. */
  | "approved"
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
  /** How much larger than on the home page the rail and the payment are. */
  zoom?: number;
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
  bar: Slab;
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
/** What holds a payment back while nobody knows how it ended. */
const BAR: [number, number, number, number] = [15, 122, 50, 7];
/** The screen sits just above the glass. */
const GLASS = 15.6;
/** The opening, in seconds: the phone comes up, then the rail and the payment
    leave it. */
const RISE = 1,
  ROLL = 0.5,
  SEND = 1.15;
const STEPS = [2, 1.6, 1.3, 1];
/** A request nobody answers rings again, after so many seconds each time. */
const AGAIN = [9, 16];

const LAMPS: Record<Signal, [number, number, number]> = {
  waiting: [1, 0.98, 0.9],
  approving: [1, 0.98, 0.9],
  approved: [1, 0.98, 0.9],
  paid: [0.62, 1, 0],
  declined: [1, 0.03, 0.02],
  unknown: [1, 0.98, 0.9],
  closed: [0.5, 0.56, 0.58],
};

/** Goes a little past its mark and settles back on it. */
const settle = (f: number) => 1 + 2.1 * (f - 1) ** 3 + 1.1 * (f - 1) ** 2;

type Perch = {
  x: number;
  y: number;
  size: number;
  turn: number;
  tone: number;
  /** Taken only while the payment is in this state. */
  when?: string;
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

  const body = createBody();
  const layers: Layer[] = [];
  const dispose = () => {
    for (const layer of layers) {
      layer.curve.dispose();
      layer.rails.dispose();
      layer.shade.dispose();
      layer.parcel.dispose();
      layer.bar.dispose();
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
      bar: slabs.build(BAR, 4, 2),
      phone: front ? null : slabs.build(PHONE, 9, 0),
      manta: front ? createManta(gl, body) : null,
      ghost: front ? null : createManta(gl, body, true),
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
  const watched = new WeakSet<Element>();
  const home = { left: 0, top: 0 };
  /** Where Manta comes into view with the end of the rail and lets go of it,
      and where the first payment sets out. */
  const doors = { enter: 0, leave: 0, start: 0 };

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
      (width < NARROW
        ? clamp(width / 780, 0.56, 1)
        : clamp(Math.min(width / 1440, window.innerHeight / 780), 0.68, 1.5)) *
      (setup.zoom ?? 1);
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
        // A place may come and go while the page keeps its size.
        if (!watched.has(element)) resized.observe(element);
        watched.add(element);
        const box = element.getBoundingClientRect();
        return {
          x: box.left - outer.left + box.width / 2,
          y: box.top - outer.top + box.height / 2,
          size: box.height,
          turn: Number(element.dataset.perch) || 0,
          tone: toneOf(element),
          when: element.dataset.when,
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
      doors.enter = firstFront(path);
      doors.leave = path.part || path.park + 150 * scale;
      doors.start = stands.length
        ? closestTo(path, stands[0].x, stands[0].y)
        : 0;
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
  const phone = {
    yaw: 0,
    pitch: 0,
    x: 0,
    y: 0,
    scale: 1,
    ring: 0,
    stand: -1,
  };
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
    /** Seconds for which she looks at the payment whatever the pointer does. */
    watch: 0,
    /** Seconds for which she looks at the phone, and how far she has turned. */
    glance: 0,
    aside: 0,
    /** Which way the reader goes: down 1, up -1; and where that was seen. */
    ahead: 0,
    seen: 0,
    /** Out of sight, near a place that has not come into view yet. */
    waits: false,
  };
  const mood = createMood();
  const pose: MantaPose = { ...REST };
  const stepOf = createSteps();
  /** The opening plays for a reader who starts at the top, and only once. */
  const entrance = !still && window.scrollY < window.innerHeight * 0.3;
  let opening = entrance,
    /** Manta still swims ahead of the end of the rail. */
    led = entrance,
    age = 0;
  let head = 0,
    pace = 0,
    parcel = -1,
    parcelPace = 0,
    parcelShown = 0,
    lamp = 0,
    pulse = { from: -1, at: 0, speed: 0 },
    /** Where on the rail the phone stands: payments come out there. */
    origin = 0,
    /** Seconds without an answer, and how often the phone has rung again. */
    waited = 0,
    rung = 0,
    /** A paid payment has gone ahead of the reader, who was at `sentFrom`. */
    sent = signal === "paid",
    sentFrom = 0,
    bar = 0,
    barAt = 0,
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
    const stand = f > 0.5 ? i + 1 : i;
    if (stand !== phone.stand && screen) {
      phone.stand = stand;
      screen.dataset.at = String(stand);
    }
    // On the first screen it comes up from below, turning in, and rings.
    const low = entrance ? 1 - settle(clamp(age / RISE)) : 0;
    phone.ring = Math.max(0, phone.ring - delta);
    const shake = still
      ? 0
      : Math.sin(clock * 62) * ease(clamp(phone.ring / 0.4));
    phone.x = mix(a.x, b.x, f);
    phone.y = mix(a.y, b.y, f);
    phone.scale = mix(a.scale, b.scale, f);
    return {
      x: phone.x + low * 130 * scale + shake * 2.4,
      y: phone.y + low * room * 0.98,
      z: 60 * scale,
      yaw: side * 18 + phone.yaw - low * 62,
      pitch: 7 + phone.pitch + low * 30,
      roll: side * -4 + low * 17 + shake * 1.1,
      scale: phone.scale,
      tone: mix(a.tone, b.tone, f),
    };
  }

  /** Nobody has answered yet: the phone rings again and Manta looks at it. */
  function remind(delta: number) {
    const at = (phone.y - scrolled()) / room;
    const open = signal === "waiting" && !still && at > 0.2 && at < 0.8;
    waited = open ? waited + delta : 0;
    if (waited < (AGAIN[rung] ?? Infinity)) return;
    waited = 0;
    rung++;
    phone.ring = 0.55;
    manta.glance = 2.4;
    const ring = (spread: number, seen: number) =>
      `0 0 0 ${spread}px rgb(200 255 0 / ${seen})`;
    screen
      ?.querySelector(".phone-go")
      ?.animate([{ boxShadow: ring(0, 0.6) }, { boxShadow: ring(20, 0) }], {
        duration: 950,
        iterations: 2,
        easing: "ease-out",
        composite: "add",
      });
  }

  /** How something stands on the rail, `up` pixels above its bed. */
  function standing(on: RailPlace, up: number) {
    const n = on.normal,
      t = on.tangent,
      way = t[0] < 0 ? -1 : 1;
    const b = [
      n[1] * t[2] - n[2] * t[1],
      n[2] * t[0] - n[0] * t[2],
      n[0] * t[1] - n[1] * t[0],
    ];
    return {
      place: {
        x: on.x + n[0] * up,
        y: on.y + n[1] * up,
        z: on.z + n[2] * up,
        yaw: 0,
        pitch: 0,
        roll: 0,
      },
      turn: new Float32Array([
        ...t.map((c) => c * way),
        ...b.map((c) => c * way),
        ...n,
      ]),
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

  /** Her place. When the phone comes down past her, she makes room for it. */
  function placeOf(perch: Perch): [number, number] {
    if (!perch.when || phone.x < perch.x) return [perch.x, perch.y];
    const [w, h] = [PHONE[0], PHONE[1]].map((side) => (side * phone.scale) / 2);
    const over = perch.x + perch.size * 1.06 - (phone.x - w);
    const past = (Math.abs(perch.y - phone.y) - h) / (perch.size * 0.45);
    const step = Math.max(0, over) * (1 - ease(clamp(past)));
    return [perch.x - step, perch.y + step * 0.14];
  }

  function moveManta(delta: number): MantaPlace | null {
    if (!perches.length || !showManta) return null;
    const middle = scrolled() + room * 0.5;
    const gone = middle - manta.seen;
    if (Math.abs(gone) > 48) {
      manta.ahead = manta.seen && !still ? Math.sign(gone) : 0;
      manta.seen = middle;
    }
    // A place in view goes first, a little ahead of the middle. When there is
    // none she goes on to the next one, to be there before the reader.
    const ahead = manta.ahead * room;
    let best = perches[0],
      least = Infinity;
    for (const perch of perches) {
      if (perch.when && !(perch.when === signal && sent)) continue;
      const off = perch.y - middle;
      const inView = Math.abs(off) < room / 2 - perch.size * 0.35;
      // A place kept for this moment goes before the usual one beside it.
      const away =
        (inView
          ? Math.abs(off - ahead * 0.18)
          : room + Math.abs(off - ahead * 0.5)) * (perch.when ? 0.5 : 1);
      if (away < least) {
        least = away;
        best = perch;
      }
    }
    const [bestX, bestY] = placeOf(best);
    const beside = best.x < 0 || best.x > width,
      edge = best.x < width / 2 ? -best.size * 1.5 : width + best.size * 1.3;
    if (led && path) {
      // She is hidden until the end of the rail comes round into view, swims
      // ahead of it and turns off past the mark of the payment.
      if (head < doors.enter) return null;
      const tip = railAt(path, head),
        [tx, ty] = tip.tangent;
      Object.assign(manta, {
        x: tip.x + tx * 84 * scale,
        y: tip.y + ty * 84 * scale - 34 * scale,
        vx: tx * pace,
        vy: ty * pace,
        size: best.size,
        turn: best.turn,
        tone: best.tone,
        set: true,
      });
      if (head > doors.leave) {
        // She brakes and turns up towards her place.
        led = false;
        if (!path.part) opening = false;
        manta.vx *= 0.42;
        manta.vy -= 1000 * scale;
      }
    } else if (!manta.set || still) {
      // Without the opening she comes in over the nearer edge of the page.
      Object.assign(manta, {
        x: still || beside ? bestX : edge,
        y: bestY,
        vx: 0,
        vy: 0,
        size: best.size,
        turn: best.turn,
        tone: best.tone,
        set: true,
      });
    }
    // On a phone there is no room to pass the words: she comes and goes by the
    // side, and waits there until her place is in view.
    const narrow = width < NARROW && !still;
    const hidden = Math.abs(best.y - middle) > room / 2 - best.size * 0.1;
    const goal = narrow && hidden && !best.when ? edge : bestX;
    // A spring with a speed limit: far flights take longer but never drag.
    const pull = 16,
      drag = 7.4;
    const far = Math.hypot(best.x - manta.x, best.y - manta.y);
    const lost = manta.waits || far > room * (narrow ? 0.8 : 1.6);
    if (lost && !led && !still) {
      // Nobody sees her go. She waits beyond the edge over which her place will
      // come in, tail and shadow too, and flies up to it when it does.
      const way = best.y < middle ? -1 : 1,
        side = best.x < width / 2 ? -1 : 1;
      const beyond = Math.max(
        room / 2 + best.size * (way < 0 ? 1.7 : 1.2),
        Math.abs(best.y - middle) + room * 0.45,
      );
      const aside = narrow || beside;
      manta.x = narrow ? edge : aside ? bestX : best.x + side * width * 0.28;
      manta.y = aside ? best.y : middle + way * beyond;
      manta.vx = manta.vy = 0;
      manta.waits = hidden;
    }
    const steps = Math.max(1, Math.ceil(delta / 0.017));
    for (let i = 0; i < steps && !led; i++) {
      const dt = delta / steps;
      manta.vx += ((goal - manta.x) * pull - manta.vx * drag) * dt;
      manta.vy += ((bestY - manta.y) * pull - manta.vy * drag) * dt;
      manta.x += manta.vx * dt;
      manta.y += manta.vy * dt;
    }
    manta.size = follow(manta.size, best.size, 3, delta);
    manta.turn = follow(manta.turn, best.turn, 3, delta);
    manta.tone = follow(manta.tone, best.tone, 3, delta);
    const speed = Math.hypot(manta.vx, manta.vy),
      flight = clamp(speed / 900);

    manta.watch = Math.max(0, manta.watch - delta);
    manta.glance = Math.max(0, manta.glance - delta);
    const lean = clamp(manta.vx / 1300, -1, 1);
    // She watches the pointer; without one, or when it leaves, the payment.
    const free = pointer.gone || manta.watch > 0;
    let toX = free ? 0.35 : focus[0] + pointer.x * width * 0.5 - manta.x,
      toY = free ? 0.4 : focus[1] + pointer.y * room * 0.5 - manta.y;
    if (free && path && parcel >= 0) {
      const place = railAt(path, parcel);
      toX = place.x - manta.x;
      toY = place.y - manta.y;
    }
    const ringing = manta.glance > 0;
    if (ringing) {
      toX = phone.x - manta.x;
      toY = phone.y + 190 * scale - manta.y;
    }
    manta.aside = follow(manta.aside, ringing ? Math.sign(toX) : 0, 4, delta);
    live(mood, pose, {
      delta,
      clock,
      still,
      flight,
      lean,
      sad: signal === "declined",
      unsure: signal === "unknown",
      toX,
      toY,
    });
    const spin = ease(mood.spin) * 360;
    const bob = still ? 0 : Math.sin(clock * 1.25) * 7;
    return {
      x: manta.x,
      y: manta.y + bob,
      z: (130 + flight * 120) * scale,
      size: manta.size * 0.62,
      yaw:
        -22 +
        manta.turn * 40 +
        lean * 26 +
        manta.aside * 20 +
        (pointer.gone ? 0 : pointer.x * 10),
      pitch:
        13 -
        clamp(manta.vy / 1500, -1, 1) * 16 +
        (pointer.gone ? 0 : pointer.y * -6),
      roll: 11 - manta.turn * 20 - lean * 20 + spin,
    };
  }

  /** The payment has been confirmed: it goes on without waiting any longer. */
  function send() {
    sent = true;
    sentFrom = scrolled();
    if (still) return;
    // A short step back before it leaves.
    parcelPace = -330 * scale;
    phone.ring = 0.3;
    mood.joy = mood.spin = 1;
    manta.watch = 3.2;
  }

  function movePayment(delta: number) {
    if (!path) return;
    const at = scrolled();
    if (at > room * 0.3) opening = led = false;
    // The end of the rail stays a step ahead of the reader.
    const ahead = at + room * 1.02;
    const goal =
      ahead > tall - room * 0.35
        ? path.length
        : reachOf(path, reach, ahead) + 260 * scale;
    const before = head;
    if (still) head = path.length;
    else if (!opening || age > ROLL) {
      const next = follow(head, Math.min(goal, path.length), 3.4, delta);
      const top = opening
        ? mix(1300, 2900, ease(clamp((age - ROLL) / 0.45)))
        : 5200;
      const most = top * scale * delta;
      head += clamp(next - head, -most, most);
      // After a leap over the page it arrives from close by.
      head = clamp(head, goal - 4200 * scale, goal + 4200 * scale);
      head = clamp(head, 0, path.length);
    }
    pace = (head - before) / delta;

    // On the first screen the payment rests at its mark, then goes along.
    const line = at + room * 0.6;
    let along = reachOf(path, reach, line);
    for (const hold of path.holds) {
      const y = railAt(path, hold).y;
      if (line > y - 620 * scale && line < y) along = Math.max(along, hold);
    }
    const rest = path.park
      ? mix(
          path.park,
          Math.max(path.park, along),
          ease(clamp(at / (room * 0.55))),
        )
      : along;
    const back = signal === "declined" || signal === "closed";
    let place = rest;
    if (back)
      // Nothing was taken: it goes back to where it came from.
      place = origin;
    else if (signal === "unknown")
      // Held. It does not pass the bar, wherever the reader goes.
      place = Math.min(barAt - (PARCEL[0] / 2 + 9) * scale, path.length);
    else if (signal === "paid" && sent)
      // It has gone ahead and waits for the reader at the edge of the window.
      place = mix(
        Math.max(rest, reachOf(path, reach, at + room) - 6 * scale),
        rest,
        ease(clamp(Math.abs(at - sentFrom) / (room * 0.6))),
      );
    place = Math.min(place, path.length - 150 * scale);
    const early = opening && age < SEND;
    if (parcel < 0 || early || still) parcel = still ? place : doors.start;
    const fast = 3400 * scale;
    if (still || early) parcelPace = 0;
    else if (Math.abs(place - parcel) > 7000) {
      parcel = place;
      parcelPace = 0;
    } else {
      const wish = clamp((place - parcel) * 4.2, -fast, fast);
      parcelPace = follow(parcelPace, wish, 11, delta);
      parcel += parcelPace * delta;
    }
    parcel = clamp(parcel, 0, Math.max(0, head - 190 * scale));
    const inside =
      (back && Math.abs(parcel - origin) < 130 * scale) ||
      head < 420 * scale ||
      early;
    parcelShown = still
      ? back
        ? 0
        : 1
      : follow(parcelShown, inside ? 0 : 1, 9, delta);
    const half = (PARCEL[0] / 2) * scale;
    loads.set([parcel, parcelShown > 0.5 ? half : 0]);

    // Light runs along the bed. The customer's yes leaves the phone as a flash
    // and reaches the payment when the processor's confirmation is there.
    run[0] = clock * 250;
    pulse.at += delta;
    const life = pulse.from >= 0 ? clamp(1 - pulse.at / 2.6) : 0;
    run[1] = pulse.from + pulse.at * pulse.speed;
    run[2] = life;
    if (signal === "paid" && !sent && (still || run[1] > parcel - half * 2))
      send();

    // The bar drops in front of a payment without an answer.
    const shut = signal === "unknown";
    const fallen = bar === 1;
    bar = still
      ? shut
        ? 1
        : 0
      : clamp(bar + (shut ? delta / 0.26 : -delta / 0.4));
    if (bar === 1 && !fallen && !still) parcelPace = -190 * scale;

    const beat = 0.5 + 0.5 * Math.sin(clock * 4.2);
    const want = ["waiting", "approving", "approved"].includes(signal)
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
    const phonePlace = movePhone(delta);
    remind(delta);
    const mantaPlace = moveManta(delta);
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
    const ride =
      rider && parcelShown > 0.02 ? standing(rider, 13 * scale) : null;
    const post = path && bar > 0.01 ? railAt(path, barAt) : null;
    // It falls faster and faster, and is lifted gently.
    const high = signal === "unknown" ? 1 - bar * bar : 1 - ease(bar);
    const gate = post ? standing(post, (17 + high * 300) * scale) : null;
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
    if (mantaPlace) {
      body.shape(pose);
      for (const layer of layers) (layer.manta ?? layer.ghost)!.pose(pose);
    }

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
            lamp: [
              ...LAMPS[signal === "paid" && !sent ? "approved" : signal],
              lamp,
            ],
            flat,
          });
        if (gate && post && post.front === above)
          layer.bar.draw({
            view,
            focus,
            tone,
            ...gate,
            scale: scale * clamp(bar * 4),
            flat,
          });
        // Nothing of the page may cut through Manta: she is always in front.
        if (layer.manta && mantaPlace && !flat) gl.clear(gl.DEPTH_BUFFER_BIT);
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
          const light = LIGHT,
            pages: [number, number] = [PAGE.back, PAGE.front];
          if (!front) objects({ light, page: PAGE.back, pages }, false);
          objects({ light, page: PAGE.front, pages }, true);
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
    const delta = stepOf(previous ? (now - previous) / 1000 : 0.016);
    if (previous && !still) {
      seen++;
      if (now - previous > 25) late++;
      if (seen === 60 || late > 24) {
        if (late > 24 && quality < STEPS.length - 1) quality++;
        seen = late = 0;
      }
    }
    previous = now;
    if (dirty) {
      dirty = false;
      measure();
    }
    clock += still ? 0 : delta;
    if (age < RISE - 0.12 && age + delta >= RISE - 0.12 && entrance)
      phone.ring = 0.55;
    age += delta;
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
    if (still || event.pointerType !== "mouse") return;
    pointer.gone = false;
    pointer.x = clamp((event.clientX / window.innerWidth) * 2 - 1, -1, 1);
    pointer.y = clamp((event.clientY / window.innerHeight) * 2 - 1, -1, 1);
  };
  const onLeave = () => (pointer.gone = true);
  // She enjoys being touched.
  const onPress = (event: PointerEvent) => {
    if (still || !manta.set || !showManta) return;
    if ((event.target as Element).closest?.("a,button,input,label,summary"))
      return;
    const box = root.getBoundingClientRect();
    const x = event.clientX - box.left - manta.x,
      y = event.clientY - box.top - manta.y;
    if (Math.hypot(x / 1.7, y) > manta.size * 0.42) return;
    mood.joy = 1;
    mood.spin ||= 1;
    manta.vy -= 320;
  };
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
  window.addEventListener("pointerdown", onPress, { passive: true });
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
      const before = signal;
      signal = nextSignal;
      if (path && phone.stand >= 0) origin = closestTo(path, phone.x, phone.y);
      // The flash takes as long as `after()` in the simulation needs for the
      // confirmation. A page in the background may skip the state before it.
      if (signal === "approved" || (signal === "paid" && before !== "approved"))
        pulse = {
          from: origin,
          at: 0,
          speed: Math.max((parcel - origin) / 0.62, 1500 * scale),
        };
      if (signal === "paid") sent = false;
      else if (signal === "unknown")
        barAt = Math.max(parcel, 0) + (PARCEL[0] / 2 + 62) * scale;
      else if (signal === "declined") phone.ring = 0.3;
      // A new payment comes out of the phone again.
      else if (
        !still &&
        signal !== "closed" &&
        before !== "waiting" &&
        before !== "approving"
      ) {
        parcel = origin;
        parcelPace = parcelShown = 0;
      }
      next();
    },
    still(value) {
      still = value;
      if (still) pointer.gone = true;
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
      window.removeEventListener("pointerdown", onPress);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", wake);
      release(setup.back, dispose);
    },
  };
}
