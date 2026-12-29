export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, f: number) => a + (b - a) * f;
export const ease = (f: number) => f * f * (3 - 2 * f);

/** A value pulled towards its target without overshooting. */
export function follow(
  value: number,
  target: number,
  rate: number,
  delta: number,
) {
  return target + (value - target) * Math.exp(-rate * delta);
}

/** Turns the seconds between two pictures into the step a drawing takes. One
    long frame is let go, so that nothing leaps. Where every frame is long the
    drawing keeps to the clock, or a slow computer would show an empty first
    screen until enough of them had passed. */
export function createSteps() {
  let behind = 0;
  return (spent: number) => {
    const step = Math.min(spent, behind > 0.2 ? 0.3 : 0.05);
    behind = spent > 0.05 ? behind + spent - 0.05 : 0;
    return step;
  };
}
