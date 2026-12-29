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
