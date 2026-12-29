// Manta on a small stage of her own, for the pages without the world. She
// hovers at her place, looks at what the visitor does and answers it.
import { compiled, openContext, release } from "../gl/core";
import { createMood, live } from "./life";
import { createBody, REST, type MantaPose } from "./manta-body";
import { createManta } from "./manta-gl";
import { clamp, createSteps, ease, follow } from "./motion";

export type Feeling = "calm" | "worried" | "lost";

export type Companion = {
  /** Looks at an element; `null` leaves her eyes to the pointer. */
  look: (at: Element | null) => void;
  feel: (next: Feeling) => void;
  /** She is glad and rolls over. */
  cheer: () => void;
  still: (next: boolean) => void;
  dispose: () => void;
};

/** Her span from tip to tip in body heights, wings in full beat. */
const SPAN = 3.2;

export async function createCompanion(
  canvas: HTMLCanvasElement,
  options: {
    still: boolean;
    /** Brightness of the ground: 0 graphite, 1 paper. */
    tone: number;
    feeling: Feeling;
    /** Where she looks while nothing happens, in pixels from her eyes. */
    gaze: [number, number];
  },
): Promise<Companion> {
  const gl = openContext(canvas, { depth: true });
  if (!gl) throw new Error("WebGL2 unavailable");
  const body = createBody(),
    manta = createManta(gl, body);
  const dispose = () => {
    manta.dispose();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
  await compiled();

  let { still, feeling } = options;
  const mood = createMood(),
    pose: MantaPose = { ...REST };
  const view = new Float32Array(4),
    focus = new Float32Array(2);
  const pointer = { x: 0, y: 0, gone: true };
  let target: Element | null = null,
    /** Turns with her gaze, but later and less. */
    turn = 0,
    nod = 0;
  const stepOf = createSteps();
  let clock = 0,
    previous = 0,
    frame = 0,
    ratio = Math.min(window.devicePixelRatio || 1, 2),
    seen = 0,
    late = 0,
    near = true,
    gone = false;

  function paint(delta: number) {
    const wide = canvas.clientWidth,
      tall = canvas.clientHeight;
    if (!wide || !tall) return;
    const w = Math.round(wide * ratio),
      h = Math.round(tall * ratio);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    view.set([0, 0, wide, tall]);
    focus.set([wide / 2, tall / 2]);
    let [toX, toY] = options.gaze;
    if (target || !pointer.gone) {
      const own = canvas.getBoundingClientRect(),
        at = target?.getBoundingClientRect();
      toX = (at ? at.left + at.width / 2 : pointer.x) - own.left - wide / 2;
      toY = (at ? at.top + at.height / 2 : pointer.y) - own.top - tall / 2;
    }
    const away = Math.hypot(toX, toY) || 1,
      wantTurn = clamp((toX / away) * clamp(away / 300)),
      wantNod = clamp((toY / away) * clamp(away / 300), -1);
    turn = still ? wantTurn : follow(turn, wantTurn, 3, delta);
    nod = still ? wantNod : follow(nod, wantNod, 3, delta);
    live(mood, pose, {
      delta,
      clock,
      still,
      flight: 0,
      lean: 0,
      sad: feeling === "worried",
      unsure: feeling === "lost",
      toX,
      toY,
    });
    body.shape(pose);
    manta.pose(pose);
    gl!.viewport(0, 0, w, h);
    gl!.clearColor(0, 0, 0, 0);
    gl!.depthMask(true);
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    gl!.enable(gl!.DEPTH_TEST);
    const size = Math.min(wide, tall) / SPAN;
    manta.draw({
      view,
      focus,
      tone: options.tone,
      rim: options.tone > 0.5 ? 0.14 : 0.32,
      place: {
        x: wide * 0.485,
        y: tall / 2 + (still ? 0 : Math.sin(clock * 1.25) * size * 0.05),
        z: 0,
        size,
        yaw: -8 + turn * 24,
        pitch: 12 - nod * 9,
        roll: 7 - turn * 7 + ease(mood.spin) * 360,
      },
    });
  }

  function tick(now: number) {
    frame = 0;
    if (gone) return;
    const delta = stepOf(previous ? (now - previous) / 1000 : 0.016);
    if (previous && !still) {
      seen++;
      if (now - previous > 25) late++;
      if (seen === 60 || late > 24) {
        if (late > 24) ratio = Math.max(1, ratio - 0.5);
        seen = late = 0;
      }
    }
    previous = now;
    clock += still ? 0 : delta;
    paint(delta);
    if (!still) next();
  }
  const next = () => {
    if (!frame && !gone && near && !document.hidden)
      frame = requestAnimationFrame(tick);
  };
  const wake = () => {
    previous = 0;
    next();
  };
  const onPointer = (event: PointerEvent) => {
    if (still || event.pointerType !== "mouse") return;
    pointer.gone = false;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  };
  const onLeave = () => (pointer.gone = true);
  const resized = new ResizeObserver(next);
  const watcher = new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    wake();
  });
  resized.observe(canvas);
  watcher.observe(canvas);
  window.addEventListener("pointermove", onPointer, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  document.addEventListener("visibilitychange", wake);
  paint(0.016);
  next();

  return {
    look(at) {
      if (at === target) return;
      target = at;
      next();
    },
    feel(nextFeeling) {
      feeling = nextFeeling;
      next();
    },
    cheer() {
      if (still) return;
      mood.joy = 1;
      mood.spin ||= 1;
    },
    still(value) {
      still = value;
      if (still) pointer.gone = true;
      wake();
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(frame);
      resized.disconnect();
      watcher.disconnect();
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", wake);
      release(canvas, dispose);
    },
  };
}
