import { createRidge } from "../gl/ridge";
import type { StageFrame } from "../gl/use-stage";

// One payment as a line in a field of lines. Five states, one drawing.

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (x: number) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};

type Look = {
  swell: number;
  noise: number;
  clean: number;
  merge: number;
  lime: number;
  limeWidth: number;
  headStrength: number;
};
const looks: Look[] = [
  // Instruction: a signal enters from the left.
  {
    swell: 0.14,
    noise: 0,
    clean: 0,
    merge: 0,
    lime: 0.12,
    limeWidth: 3,
    headStrength: 1,
  },
  // Processing: the field works.
  {
    swell: 1,
    noise: 0,
    clean: 0,
    merge: 0,
    lime: 0.85,
    limeWidth: 3,
    headStrength: 0,
  },
  // Unknown: evidence is noise, the payment is not lost.
  {
    swell: 0.5,
    noise: 1,
    clean: 0,
    merge: 0,
    lime: 0.42,
    limeWidth: 3,
    headStrength: 0,
  },
  // Confirmed: one clean peak.
  {
    swell: 0.12,
    noise: 0,
    clean: 1,
    merge: 0,
    lime: 1,
    limeWidth: 4,
    headStrength: 0,
  },
  // Settled: every line becomes one.
  {
    swell: 0,
    noise: 0,
    clean: 0,
    merge: 1,
    lime: 1,
    limeWidth: 15,
    headStrength: 0,
  },
];
export type PaymentInput = {
  still: boolean;
  step: number;
  /** 0..1 from the first step to the end of the second. */
  travel: number;
  /** 0..1 while the section enters the screen. */
  entered: number;
  /** A refused resend shakes the field. */
  refusedAt: number;
  pointer: [number, number, number];
};

export function createPayment(canvas: HTMLCanvasElement) {
  const ridge = createRidge(canvas);
  if (!ridge) return null;
  const now: Look = { ...looks[0] };
  return {
    draw(frame: StageFrame, input: PaymentInput) {
      const { width: w, height: h, delta } = frame;
      const target = looks[input.step];
      const rate = input.still ? 1 : 1 - Math.exp(-delta * 3.6);
      for (const key of Object.keys(now) as (keyof Look)[])
        now[key] += (target[key] - now[key]) * rate;
      const since = (performance.now() - input.refusedAt) / 1000;
      const refused =
        since < 1.1 ? Math.sin(since * 34) * Math.exp(-since * 4) : 0;
      const portrait = h > w;
      ridge.draw({
        width: w,
        height: h,
        time: input.still ? 6 : frame.time,
        top: portrait ? h * 0.24 : h * 0.26,
        bottom: portrait ? h * 0.54 : h * 0.95,
        centre: (portrait ? w * 0.5 : w * 0.67) + refused * 16,
        spread: portrait ? w * 0.34 : w * 0.17,
        floor: portrait ? h * 0.4 : h * 0.5,
        own: portrait ? 15 : 17,
        open: portrait ? [0, w * 0.06] : [w * 0.4, w * 0.12],
        ...now,
        swell: now.swell * (portrait ? 0.62 : clamp(h / 900, 0.6, 1.3)),
        noise:
          now.noise * (portrait ? 0.46 : clamp(h / 900, 0.6, 1.3)) +
          Math.abs(refused) * 0.7,
        clean: now.clean * (portrait ? 0.7 : clamp(h / 900, 0.6, 1.4)),
        limeWidth: now.limeWidth * (portrait ? 0.8 : 1),
        head:
          w *
          mix(
            portrait ? -0.04 : 0.36,
            portrait ? 0.5 : 0.67,
            smooth(input.travel),
          ),
        show: input.still ? 1 : clamp(input.entered * 1.25),
        lines: portrait ? 26 : 34,
        pointer: input.still ? undefined : input.pointer,
      });
    },
    dispose: () => ridge.dispose(),
  };
}
