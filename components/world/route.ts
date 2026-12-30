// Turns the page into a route: the rail is laid from the boxes of real
// elements, so it follows the text wherever the layout puts it.
import type { Knot } from "./path";

/** Below this width the page is one column. */
export const NARROW = 1000;

export type Stop = {
  /** Name of the element (`data-rail`) this point refers to. */
  on: string;
  /** Place inside that element: 0…1 from its left and top edge. */
  x: number;
  y: number;
  /** Pixels added on top, for keeping clear of an edge. */
  dx?: number;
  dy?: number;
  /** Height over the page, turn around the direction of travel, width. */
  z?: number;
  roll?: number;
  width?: number;
  front?: boolean;
  /** Where the payment waits until the reader scrolls past it. */
  park?: boolean;
  /** Where it waits in sight while the phone above is being read. */
  hold?: boolean;
  /** Where Manta lets go of the end of the rail, if not just past the mark. */
  part?: boolean;
};

export type Box = {
  left: number;
  top: number;
  width: number;
  height: number;
  tone: number;
};

/** Height, turn and layer carry on from the stop before when not given. */
export function knotsFrom(
  stops: Stop[],
  boxes: ReadonlyMap<string, Box>,
  scale = 1,
): Knot[] {
  let last = { z: 0, roll: 0, width: 96, front: false };
  const knots: Knot[] = [];
  for (const stop of stops) {
    const box = boxes.get(stop.on);
    last = {
      z: stop.z ?? last.z,
      roll: stop.roll ?? last.roll,
      width: stop.width ?? last.width,
      front: stop.front ?? last.front,
    };
    if (!box) continue;
    knots.push({
      x: box.left + box.width * stop.x + (stop.dx ?? 0) * scale,
      y: box.top + box.height * stop.y + (stop.dy ?? 0) * scale,
      z: last.z * scale,
      roll: last.roll,
      width: last.width * scale,
      front: last.front,
      tone: box.tone,
      park: stop.park,
      hold: stop.hold,
      part: stop.part,
    });
  }
  return knots;
}
