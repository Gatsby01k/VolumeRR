// Scroll plan of the opening scene, in screens. Shared by layout and motion.
export const plan = {
  /** The cover leaves the page. */
  peel: 1,
  /** The headline settles into the title of the scene underneath. */
  settle: [0.86, 1.2],
  /** Then each market holds the page for a while. */
  dwell: 1.14,
  step: 0.42,
} as const;

/** Total height of the section: the pinned screen plus its travel. */
export const liftScreens = (markets: number) =>
  1 + plan.dwell + plan.step * markets;

export const marketAt = (screens: number, markets: number) =>
  Math.max(
    0,
    Math.min(markets - 1, Math.floor((screens - plan.dwell) / plan.step)),
  );

/** Scroll offset, in screens, that shows a market. */
export const screensFor = (index: number) =>
  plan.dwell + plan.step * (index + 0.4);
