import { createRidge } from "./gl/ridge";
import type { StageFrame } from "./gl/use-stage";

export const stateIds = [
  "pending",
  "unknown",
  "confirmed",
  "attention",
] as const;
export type StateId = (typeof stateIds)[number];
type Look = {
  swell: number;
  noise: number;
  clean: number;
  limeWidth: number;
  red: number;
  green: number;
};
const looks: Record<StateId, Look> = {
  pending: { swell: 1, noise: 0, clean: 0, limeWidth: 3, red: 0.804, green: 1 },
  unknown: {
    swell: 0.5,
    noise: 1,
    clean: 0,
    limeWidth: 3,
    red: 0.804,
    green: 1,
  },
  confirmed: {
    swell: 0.1,
    noise: 0,
    clean: 1,
    limeWidth: 4.5,
    red: 0.804,
    green: 1,
  },
  attention: {
    swell: 0.2,
    noise: 0.32,
    clean: -0.42,
    limeWidth: 4,
    red: 1,
    green: 0.145,
  },
};

/** The same field for every state; only the evidence changes. */
export function createStateField(canvas: HTMLCanvasElement) {
  const ridge = createRidge(canvas);
  if (!ridge) return null;
  const now = { ...looks.pending };
  let show = 0;
  return {
    draw(
      frame: StageFrame,
      input: {
        still: boolean;
        state: StateId;
        pointer: [number, number, number];
      },
    ) {
      const { width: w, height: h, delta } = frame;
      const rate = input.still ? 1 : 1 - Math.exp(-delta * 4.2);
      for (const key of Object.keys(now) as (keyof Look)[])
        now[key] += (looks[input.state][key] - now[key]) * rate;
      show = input.still ? 1 : Math.min(1, show + delta / 1.3);
      const small = w < 700;
      const scale = Math.min(1, h / 470);
      ridge.draw({
        width: w,
        height: h,
        time: input.still ? 6 : frame.time,
        top: h * 0.36,
        bottom: h * 0.98,
        centre: small ? w * 0.5 : w * 0.56,
        spread: small ? w * 0.34 : w * 0.21,
        floor: h * 0.66,
        swell: now.swell * scale,
        noise: now.noise * scale * 0.8,
        clean: now.clean * scale,
        merge: 0,
        head: 0,
        headStrength: 0,
        lime: 1,
        limeWidth: now.limeWidth,
        show,
        lines: small ? 22 : 30,
        own: small ? 13 : 17,
        accent: [now.red, now.green, now.red > 0.95 ? 0.118 : 0],
        pointer: input.still ? undefined : input.pointer,
      });
    },
    dispose: () => ridge.dispose(),
  };
}
