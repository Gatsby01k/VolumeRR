/**
 * Wide pictures of the rail for the first screen of a page. The number is the
 * empty part of the picture above its first object: the page pulls the picture
 * up by it, so that every object starts at the same distance from the words.
 * `tests/stills.test.ts` measures the files.
 */
export const stillAir = {
  ask: 0.135,
  braces: 0.13,
  cross: 0.208,
  digital: 0.095,
  end: 0.345,
  gates: 0.2,
  handset: 0.26,
  link: 0.12,
  loop: 0.19,
  pair: 0.147,
  payins: 0.13,
  payouts: 0.185,
  settlement: 0.17,
  signal: 0.13,
  unknown: 0.19,
  vee: 0.107,
} as const;

export type StillName = keyof typeof stillAir;
