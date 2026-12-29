// What makes Manta alive: the beat of her wings, her gaze, her lids and what
// she makes of the news. The world of the home page and the small stage of the
// other pages share it.
import type { MantaPose } from "./manta-body";
import { clamp, follow, mix } from "./motion";

export type Mood = {
  /** 1 and falling after good news. */
  joy: number;
  sulk: number;
  doubt: number;
  /** 1 … 0 while she rolls over once. */
  spin: number;
  /** Slow and quick beat of the wings. */
  calm: number;
  quick: number;
  lookX: number;
  lookY: number;
  /** Seconds until the next blink; below 0 the lids are moving. */
  blink: number;
};

export const createMood = (): Mood => ({
  joy: 0,
  sulk: 0,
  doubt: 0,
  spin: 0,
  calm: 0.4,
  quick: 0,
  lookX: 0,
  lookY: 0,
  blink: 2.4,
});

/** Lives on for `delta` seconds and bends `pose` to what she feels. */
export function live(
  mood: Mood,
  pose: MantaPose,
  now: {
    delta: number;
    clock: number;
    still: boolean;
    /** How fast she flies, 0 … 1, and how far she leans into it, -1 … 1. */
    flight: number;
    lean: number;
    sad: boolean;
    unsure: boolean;
    /** From her eyes to what she looks at, in pixels, y downwards. */
    toX: number;
    toY: number;
  },
) {
  const { delta, clock, still, flight, lean } = now;
  // With reduced motion there are no ways, only places to be.
  const pull = (value: number, target: number, rate: number) =>
    still ? target : follow(value, target, rate, delta);
  mood.joy = pull(mood.joy, 0, 0.55);
  mood.sulk = pull(mood.sulk, now.sad ? 1 : 0, 2.4);
  mood.doubt = pull(mood.doubt, now.unsure ? 1 : 0, 2.4);
  mood.spin = Math.max(0, mood.spin - delta / 1.05);

  // Wings: slow while hovering, strong in flight and when she is glad.
  const lively = clamp(flight + mood.joy * 0.8);
  mood.calm += still ? 0 : delta * 1.5;
  mood.quick += still ? 0 : delta * mix(7.2, 12.5, flight);
  const flap = still
    ? 0
    : mix(Math.sin(mood.calm) * 7, Math.sin(mood.quick) * 24, lively);
  pose.liftLeft = 8 + flap + lean * 9;
  pose.liftRight = 20 + flap - lean * 9;
  pose.curlLeft = 80 - flap * 0.7;
  pose.curlRight = 66 - flap * 0.7;
  pose.open = 56;
  pose.tailSide = -60 + (still ? 0 : Math.sin(clock * 1.1) * 14) - lean * 30;
  pose.tailDrop = 70;

  // In doubt she looks from one side to the other.
  let { toX } = now;
  const away = Math.hypot(toX, now.toY) || 1,
    attention = clamp(away / 260);
  if (mood.doubt > 0.05)
    toX = mix(toX, Math.sin(clock * 1.7) * away, mood.doubt);
  mood.lookX = pull(mood.lookX, (toX / away) * attention, 6);
  mood.lookY = pull(mood.lookY, (-now.toY / away) * attention, 6);
  pose.lookX = clamp(mood.lookX, -1, 1);
  pose.lookY = clamp(mood.lookY, -1, 1);

  mood.blink -= delta;
  if (mood.blink < -0.16) mood.blink = 2.2 + ((clock * 7.31) % 3.4);
  const blink =
    mood.blink < 0 && !still ? Math.sin((-mood.blink / 0.16) * Math.PI) : 0;
  pose.lid = clamp(0.05 + mood.sulk * 0.28 + mood.doubt * 0.12 + blink);
  pose.brow = mood.joy * 1.2 - mood.sulk * 0.9 + mood.doubt * 0.7;
  pose.smile = 1 + mood.joy * 0.7 - mood.sulk * 1.9 - mood.doubt * 0.8;
}
