import { fitCanvas } from "./core";
import { createEngraving } from "./engraving";
import { frameOf, place, reliefs, type MarketId } from "./relief";
import { sunOver } from "./sun";
import type { StageFrame } from "./use-stage";

type Panel = { id: MarketId; share: number; turn: number; leaving: boolean };
export type Place = { id: MarketId; x: number; y: number; show: number };
export type PanelsInput = {
  still: boolean;
  markets: MarketId[];
  /** Where the portraits stand: left, top, right, bottom in CSS pixels. */
  area?: [number, number, number, number];
  /** Where the rails outside the land begin: left, softness, top, softness. */
  fade?: [number, number, number, number];
  sink?: [number, number];
  gap?: number;
  base?: number;
  pointer?: [number, number, number];
  way?: 1 | -1;
  onPlaces?: (places: Place[]) => void;
};

const smooth = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};
const order = Object.keys(reliefs);

/** One sheet of rails; every chosen market rises in its own part of it. */
export function createPanels(canvas: HTMLCanvasElement) {
  const engraving = createEngraving(canvas);
  if (!engraving) return null;
  let panels: Panel[] = [],
    intro = 0;
  const lights = new Map<
    MarketId,
    { at: number; altitude: number; azimuth: number }
  >();
  const lightOver = (id: MarketId, time: number) => {
    const known = lights.get(id);
    if (known && time - known.at < 20) return known;
    const [lon, lat] = reliefs[id].city;
    const light = { at: time, ...sunOver(new Date(), lon, lat) };
    lights.set(id, light);
    return light;
  };
  return {
    draw(frame: StageFrame, input: PanelsInput) {
      fitCanvas(canvas, frame.ratio);
      const { still, markets } = input;
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      const ease = still ? 1 : 1 - Math.exp(-frame.delta * 5.5);
      intro = still ? 1 : Math.min(1, intro + frame.delta / 1.3);
      for (const id of markets)
        if (!panels.some((panel) => panel.id === id))
          panels.push({ id, share: 0, turn: 0, leaving: false });
      panels.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
      for (const panel of panels) {
        panel.leaving = !markets.includes(panel.id);
        panel.share += ((panel.leaving ? 0 : 1) - panel.share) * ease;
        const step = (panel.leaving ? -1.9 : 0.85) * frame.delta;
        panel.turn = still
          ? panel.leaving
            ? 0
            : 1
          : Math.max(0, Math.min(1, panel.turn + step));
      }
      panels = panels.filter(
        (panel) => !panel.leaving || (panel.turn > 0 && panel.share > 0.004),
      );
      // On a phone the easternmost city needs room for its mark.
      const [west, north, east, south] = input.area ?? [
        0,
        0,
        w < 760 ? w * 0.97 : w,
        h,
      ];
      const shared = {
        width: w,
        height: h,
        time: still ? 4 : frame.time,
        fade:
          input.fade ?? ([-60, 1, -60, 1] as [number, number, number, number]),
        sink: input.sink,
        gap: input.gap ?? Math.max(3.6, h / 92),
        base: input.base ?? 0.1,
        pointer: still ? undefined : input.pointer,
        way: input.way,
        reach: 1 - Math.pow(1 - intro, 2.4),
        keep: true,
      };
      engraving.clear();
      const total = panels.reduce((sum, panel) => sum + panel.share, 0);
      if (total < 0.001) {
        engraving.draw(null, null, 1, {
          ...shared,
          center: [(west + east) / 2, (north + south) / 2],
          size: south - north,
          sun: { altitude: 40, azimuth: 120 },
        });
        input.onPlaces?.([]);
        return;
      }
      let left = west;
      const places: Place[] = [];
      panels.forEach((panel, i) => {
        const last = i === panels.length - 1;
        const right = last
          ? east
          : left + (panel.share / Math.max(total, 1)) * (east - west);
        const size = Math.min(
          (south - north) * 1.2,
          Math.max(right - left, (east - west) / 3) * 1.22,
        );
        const center: [number, number] = [
          (left + right) / 2,
          (north + south) / 2,
        ];
        engraving.draw(null, panel.id, smooth(panel.turn), {
          ...shared,
          center,
          size,
          sun: lightOver(panel.id, still ? 0 : frame.time),
          clip: [i ? left : 0, 0, last ? w : right, h],
        });
        const relief = reliefs[panel.id];
        const spot = place(frameOf(relief), ...relief.city);
        places.push({
          id: panel.id,
          x: center[0] + spot[0] * size,
          y: center[1] + spot[1] * size,
          show: smooth(panel.turn * 2.2 - 1.2),
        });
        left = right;
      });
      input.onPlaces?.(places);
    },
    dispose: () => engraving.dispose(),
  };
}
