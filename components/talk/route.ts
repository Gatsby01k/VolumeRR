import { NARROW, type Stop } from "../world/route";

// One line from edge to edge: the rail of the contact page. It comes in on the
// left, passes behind the phone and goes out on the right, where the message
// waits on it.
const wide: Stop[] = [
  { on: "talk-pass", x: -0.12, y: 1.06, z: -60, roll: 24 },
  { on: "talk-pass", x: 0.03, y: 0.9, z: -40, roll: 16 },
  { on: "talk-pass", x: 0.17, y: 0.66, z: -30, roll: -4, part: true },
  { on: "talk-pass", x: 0.33, y: 0.68, z: -80, roll: -14 },
  { on: "talk-pass", x: 0.5, y: 0.8, z: -110, roll: 0 },
  { on: "talk-pass", x: 0.66, y: 0.72, z: -80, roll: 14 },
  { on: "talk-pass", x: 0.8, y: 0.56, z: 0, roll: 6, park: true },
  { on: "talk-pass", x: 0.95, y: 0.5, z: 0, roll: -10 },
  { on: "talk-pass", x: 1.28, y: 0.3, z: -40, roll: -24 },
];
const narrow: Stop[] = [
  { on: "talk-pass", x: -0.3, y: 0.7, z: -40, roll: 20 },
  { on: "talk-pass", x: 0.05, y: 0.6, z: -40, roll: 10 },
  { on: "talk-pass", x: 0.4, y: 0.5, z: -40, roll: 0, park: true },
  { on: "talk-pass", x: 0.95, y: 0.4, z: -40, roll: -10 },
  { on: "talk-pass", x: 1.6, y: 0.1, z: -40, roll: -20 },
];

export const talkRoute = (width: number) => (width < NARROW ? narrow : wide);
