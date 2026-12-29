export type MantaAction =
  | "reveal"
  | "ready"
  | "explore"
  | "brief_added"
  | "attention"
  | "enquiry_received"
  | "reduced_static"
  | "hidden";
export type MantaPose = {
  left: number;
  right: number;
  tail: number;
  yaw: number;
  pitch: number;
  roll: number;
  x: number;
  y: number;
  blink: number;
  gaze: number;
  lift: number;
};
export const restPose: MantaPose = {
  left: 0,
  right: 0,
  tail: 0,
  yaw: 0,
  pitch: 0,
  roll: 0,
  x: 0,
  y: 0,
  blink: 0,
  gaze: 0,
  lift: 0,
};
export const clipDuration: Record<MantaAction, number> = {
  reveal: 800,
  ready: 0,
  explore: 440,
  brief_added: 320,
  attention: 180,
  enquiry_received: 420,
  reduced_static: 0,
  hidden: 0,
};
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const pulse = (time: number, from: number, peak: number, to: number) =>
  smooth((time - from) / (peak - from)) *
  (1 - smooth((time - peak) / (to - peak)));

// Fin angles, body orientation and paper contact are sampled from ONE clock.
// No image/pose replacement occurs at a state boundary.
export function sampleManta(action: MantaAction, elapsedMs: number): MantaPose {
  const p = { ...restPose };
  const duration = clipDuration[action];
  if (!duration || elapsedMs >= duration || elapsedMs < 0) return p;
  const t = elapsedMs / duration;
  switch (action) {
    case "reveal": {
      const emerge = 1 - smooth(elapsedMs / 300);
      const contact = pulse(elapsedMs, 300, 410, 620);
      p.x = emerge * 1.6;
      p.yaw = emerge * -0.16;
      p.left = pulse(elapsedMs, 48, 248, 576) * 0.75;
      p.right = contact * 0.62;
      p.tail = pulse(elapsedMs, 144, 416, 728) * 0.65;
      p.lift = contact * 12;
      p.blink = pulse(elapsedMs, 680, 730, 790);
      break;
    }
    case "explore": {
      const look = pulse(t, 0, 0.38, 1);
      p.yaw = look * 0.11;
      p.gaze = look;
      p.left = look * 0.25;
      p.right = look * 0.15;
      p.tail = pulse(t, 0.12, 0.6, 1) * 0.3;
      break;
    }
    case "brief_added": {
      const handoff = pulse(t, 0, 0.45, 1);
      p.right = handoff * 0.9;
      p.left = handoff * 0.22;
      p.tail = pulse(t, 0.12, 0.67, 1) * 0.55;
      p.gaze = handoff * 0.6;
      break;
    }
    case "attention":
      p.pitch = pulse(t, 0, 0.45, 1) * 0.06;
      p.gaze = pulse(t, 0, 0.45, 1) * 0.6;
      break;
    case "enquiry_received": {
      const settle = pulse(t, 0, 0.32, 1);
      p.left = settle * 0.3;
      p.right = settle * 0.35;
      p.pitch = settle * 0.035;
      p.blink = pulse(t, 0.55, 0.72, 0.94);
      break;
    }
  }
  return p;
}

const falloff = (x: number, low: number, high: number) =>
  smooth((x - low) / (high - low));
export function rigWeights(u: number, v: number): [number, number, number] {
  return [
    (1 - falloff(u, 0.12, 0.43)) * (1 - falloff(v, 0.28, 0.53)),
    falloff(u, 0.73, 0.96) * falloff(v, 0.58, 0.82),
    (1 - falloff(u, 0.24, 0.43)) * falloff(v, 0.56, 0.75),
  ];
}
