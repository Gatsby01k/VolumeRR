import { createCover } from "../gl/cover";
import {
  blendPose,
  cornerOnScreen,
  flatPolygon,
  peel,
  pulledTo,
  solveCurl,
  type Cloth,
  type Point,
} from "../gl/curl";
import { createEngraving } from "../gl/engraving";
import { compiled, fitCanvas } from "../gl/core";
import { frameOf, place, reliefs, type MarketId } from "../gl/relief";
import { sunOver } from "../gl/sun";
import type { StageFrame } from "../gl/use-stage";
import { createMantaRenderer } from "@/lib/manta/renderer";
import { restPose, type MantaPose } from "@/lib/manta/motion";
import { marketAt, plan } from "./lift-plan";

// The opening scene. Manta holds the corner of the cover; scrolling lets it
// pull the cover off and shows the markets printed on the paper underneath.

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (x: number) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const outExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -9 * clamp(x)));
const follow = (delta: number, rate: number) => 1 - Math.exp(-delta * rate);

export type LiftInput = {
  still: boolean;
  /** A market held by pointer or focus; otherwise scroll decides. */
  held: number | null;
  markets: MarketId[];
  onMarket: (index: number) => void;
};

export async function loadLift(root: HTMLElement) {
  const part = <T extends HTMLElement>(name: string) =>
    root.querySelector<T>(`[data-part="${name}"]`)!;
  const stage = part("stage"),
    cover = part("cover"),
    coverCanvas = part<HTMLCanvasElement>("sheet"),
    echo = part("echo"),
    title = part("title"),
    actions = part("actions"),
    print = part<HTMLCanvasElement>("print"),
    mantaCanvas = part<HTMLCanvasElement>("manta"),
    handle = part("handle"),
    city = part("city"),
    list = part("markets");
  // The cover, the print and Manta get ready side by side.
  const sheet = createCover(coverCanvas);
  if (!sheet) return () => null;
  const engraving = createEngraving(print);
  const [manta] = await Promise.all([
    createMantaRenderer(mantaCanvas, "/brand/manta-hero.webp").catch(
      () => null,
    ),
    compiled(),
  ]);

  return () => {
    let size = 300,
      reach = 1,
      center: Point = [0, 0],
      extent = 0,
      beside = false,
      width = 0,
      height = 0;
    let progress = -1,
      speed = 0,
      phase = 0.6,
      settled = 0,
      intro = 0,
      near = 0;
    let from = 0,
      to = 0,
      turn = 1,
      shown = -1;
    let pull = 0,
      pulling = false,
      point: Point = [0, 0],
      target: Point = [0, 0],
      offset: Point = [0, 0],
      tip: Point = [0, 0];
    let pointer: Point | null = null,
      pointerAge = 9,
      gaze = 0,
      blinkAt = 3.2;
    let away = false,
      mode: boolean | null = null;
    const light = { altitude: 40, azimuth: 120, at: -99 };

    // How far the corner may open without touching the words.
    const measure = (w: number, h: number) => {
      width = w;
      height = h;
      const portrait = h > w;
      const box = stage.getBoundingClientRect();
      const limit =
        (portrait ? actions : title).getBoundingClientRect().bottom -
        box.top +
        (portrait ? 10 : 0);
      const full = portrait
        ? clamp(w * 0.42, 132, 330)
        : clamp(Math.min(w * 0.215, h * 0.42), 170, 460);
      reach = 0.42;
      for (let open = 1; open > 0.42; open -= 0.04) {
        const corner = cornerOnScreen(solveCurl(w, h, peel(0, w, h, open)));
        const body = full * mix(0.72, 1, smooth((open - 0.4) / 0.6));
        if (corner[1] - body * 0.08 >= limit) {
          reach = open;
          size = body;
          break;
        }
        size = body;
      }
      mantaCanvas.style.width = mantaCanvas.style.height = `${size}px`;
    };
    // The portrait takes the room the words leave.
    const compose = (w: number, h: number, still: boolean) => {
      const box = print.getBoundingClientRect();
      beside = false;
      if (still && h > w * 0.8) {
        // Without motion the portrait is a block of its own on a phone.
        extent = Math.min(w * 1.06, h * 0.98);
        center = [w * 0.5, h * 0.5];
      } else if (h > w) {
        const head = title.getBoundingClientRect(),
          high =
            head.top - stage.getBoundingClientRect().top + head.height * 0.27,
          low = list.getBoundingClientRect().top - box.top - 10;
        // On a short phone it stands beside the words instead of under them.
        beside = low - high < h * 0.24;
        extent = beside
          ? Math.min(w * 0.57, low - 14)
          : Math.min(w * 1.12, (low - high) * 1.24);
        center = beside
          ? [w - extent * 0.42, low - extent * 0.5]
          : [w * 0.54, (high + low) / 2];
      } else {
        extent = Math.min(h * 1.06, w * 0.575);
        center = [w * 0.73, h * 0.5];
      }
    };

    const local = (event: PointerEvent): Point => {
      const box = stage.getBoundingClientRect();
      return [event.clientX - box.left, event.clientY - box.top];
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointer = local(event);
      pointerAge = 0;
      if (pulling) target = [pointer[0] + offset[0], pointer[1] + offset[1]];
    };
    const down = (event: PointerEvent) => {
      if (event.pointerType === "touch" || event.button !== 0) return;
      event.preventDefault();
      handle.setPointerCapture(event.pointerId);
      const at = local(event);
      offset = [tip[0] - at[0], tip[1] - at[1]];
      if (pull < 0.05) point = tip;
      target = tip;
      pulling = true;
      handle.dataset.held = "true";
    };
    const up = () => {
      if (!pulling) return;
      pulling = false;
      delete handle.dataset.held;
      const opened =
        Math.hypot(width - target[0], height - target[1]) /
        Math.hypot(width, height);
      // Pulled past the middle: the page goes the rest of the way.
      if (opened > 0.72 && progress < 0.6)
        window.scrollTo({
          top:
            root.getBoundingClientRect().top +
            window.scrollY +
            height * (plan.dwell + 0.08),
          behavior: "smooth",
        });
    };
    window.addEventListener("pointermove", move, { passive: true });
    handle.addEventListener("pointerdown", down);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);

    const drawPrint = (
      frame: StageFrame,
      input: LiftInput,
      w: number,
      h: number,
      open: [number, number, number, number] | null,
    ) => {
      if (!engraving) return;
      fitCanvas(print, frame.ratio);
      if (frame.time - light.at > 20 || light.at < 0) {
        const [lon, lat] = reliefs[input.markets[to]].city;
        Object.assign(light, sunOver(new Date(), lon, lat), { at: frame.time });
      }
      const portrait = h > w;
      // Until the cover moves, its open corner shows nothing but rails; the
      // first land rises from them as the paper comes into view.
      const shownPaper = input.still ? 1 : smooth((progress - 0.06) / 0.24);
      const risen = Math.max(shownPaper, smooth(pull));
      engraving.draw(
        risen < 1 ? null : input.markets[from],
        input.markets[to],
        risen < 1 ? risen : smooth(turn),
        {
          width: w,
          height: h,
          center,
          size: extent,
          time: input.still ? 4 : frame.time,
          // On a phone the rails begin under the words, not behind them.
          fade:
            input.still && h > w * 0.8
              ? [-60, 1, -60, 1]
              : beside
                ? [mix(-60, w * 0.54, shownPaper), w * 0.05, -60, 1]
                : portrait
                  ? [-60, 1, center[1] - extent * 0.36, 6]
                  : [w * 0.52, w * 0.07, -60, 1],
          sink:
            portrait && !input.still
              ? [mix(h * 1.2, center[1] + extent * 0.44, shownPaper), h * 0.03]
              : [h * 2, 1],
          sun: light,
          gap: portrait ? 5 : clamp(h / 150, 5, 8),
          pointer:
            pointer && !input.still
              ? [pointer[0], pointer[1], clamp(1.4 - pointerAge)]
              : undefined,
          clip: open ?? undefined,
        },
      );
      const relief = reliefs[input.markets[to]];
      const spot = place(frameOf(relief), ...relief.city);
      const x = center[0] + spot[0] * extent;
      city.style.transform = `translate(${x.toFixed(1)}px,${(center[1] + spot[1] * extent).toFixed(1)}px)`;
      city.dataset.side = x > w - 190 ? "left" : "right";
      city.dataset.bare = String(beside);
      const formed = risen < 1 ? risen : turn;
      city.style.setProperty("--show", smooth(formed * 2.4 - 1.4).toFixed(3));
      list.style.opacity = shownPaper.toFixed(3);
    };

    const swim = (time: number, effort: number): MantaPose => {
      const beat = Math.sin(time * (1.7 + effort * 5));
      const blink =
        time > blinkAt ? Math.sin(clamp((time - blinkAt) / 0.17) * Math.PI) : 0;
      if (time > blinkAt + 0.17)
        blinkAt = time + 2.4 + ((time * 7.3) % 1) * 3.4;
      return {
        ...restPose,
        left: (0.09 + effort * 0.5) * (beat * 0.5 + 0.5),
        right: effort * 0.2 * (beat * 0.5 + 0.5),
        tail: (0.12 + effort * 0.4) * Math.sin(time * 1.3 + 0.8),
        roll: 0.018 * Math.sin(time * 0.9) - effort * 0.05,
        pitch: 0.02 * Math.sin(time * 0.7 + 2),
        gaze,
        blink,
      };
    };

    return {
      draw(frame: StageFrame, input: LiftInput) {
        const { width: w, height: h, delta } = frame;
        if (w !== width || h !== height || mode !== input.still) {
          mode = input.still;
          measure(w, h);
          compose(print.clientWidth || w, print.clientHeight || h, input.still);
        }
        const box = root.getBoundingClientRect();
        const screens = input.still ? 0 : -box.top / h;
        const goal = clamp(screens / plan.peel);
        if (progress < 0) {
          progress = goal;
          if (goal > 0.02 || input.still) intro = 1;
        }
        const before = progress;
        progress += (goal - progress) * (input.still ? 1 : follow(delta, 11));
        if (Math.abs(goal - progress) < 0.0004) progress = goal;
        const pace = delta ? Math.abs(progress - before) / delta : 0;
        speed += (pace - speed) * follow(delta, 6);
        intro = input.still ? 1 : Math.min(1, intro + delta / 1.75);
        pointerAge += delta;

        // Markets: one morph at a time, faster when another one is waiting.
        const wanted = input.held ?? marketAt(screens, input.markets.length);
        if (turn >= 1 && wanted !== to) {
          from = to;
          to = wanted;
          turn = 0;
          light.at = -99;
        }
        if (to !== shown) {
          shown = to;
          input.onMarket(to);
        }
        turn = input.still
          ? 1
          : Math.min(1, turn + delta / (wanted === to ? 1.05 : 0.45));

        // Cover.
        const grabbed = smooth(intro * 3.6);
        const lifted = outExpo((intro - 0.2) / 0.8);
        near +=
          ((pointer &&
          !pulling &&
          Math.hypot(pointer[0] - tip[0], pointer[1] - tip[1]) < size
            ? 1
            : 0) -
            near) *
          follow(delta, 5);
        const opened = reach * (lifted + near * 0.055);
        phase += delta * (0.75 + speed * 3.2);
        const cloth: Cloth = {
          ripple: input.still ? 5 : 7 + Math.min(20, speed * 20) + pull * 6,
          phase,
          drag: 22,
          grip: 1,
        };
        pull += ((pulling ? 1 : 0) - pull) * follow(delta, pulling ? 16 : 5);
        if (pull < 0.002) pull = 0;
        point = [
          point[0] + (target[0] - point[0]) * follow(delta, 15),
          point[1] + (target[1] - point[1]) * follow(delta, 15),
        ];
        const pose = blendPose(
          peel(progress, w, h, opened),
          pulledTo(point, w, h),
          pull,
        );
        const curl = solveCurl(w, h, pose);
        tip = cornerOnScreen(curl, cloth);
        const gone = progress >= 1 && pull === 0;

        // Manta holds the corner; the body moves around the hand.
        const held = !mantaCanvas.hidden && !!manta;
        const outside = tip[0] < -size || tip[1] < -size * 1.2 || gone;
        if (held && !outside) {
          const effort = input.still
            ? 0
            : clamp(speed * 1.1 + (1 - lifted) * 0.9 + pull * 0.35);
          const look =
            pointer && pointerAge < 4
              ? pointer
              : ([w * 0.3, h * 0.62] as Point);
          gaze +=
            ((pointer && pointerAge < 4 ? 0.95 : 0.35) - gaze) *
            follow(delta, 4);
          const body = input.still ? restPose : swim(frame.time, effort);
          const tilt =
            -0.5 * smooth(progress * 1.4) + (h > w ? 0.12 : 0) - pull * 0.12;
          const hand = manta.grip(body, tilt);
          const enter = (1 - grabbed) * size * 0.95;
          const left = tip[0] - hand[0] * size + enter,
            top = tip[1] - hand[1] * size + enter * 0.7;
          const dx = look[0] - (left + size * 0.5),
            dy = look[1] - (top + size * 0.45),
            far = Math.hypot(dx, dy) || 1;
          const angle = (65 * Math.PI) / 180 - tilt,
            c = Math.cos(angle),
            s = Math.sin(angle);
          manta.draw(
            body,
            [
              (dx / far) * c - (dy / far) * s,
              -((dx / far) * s + (dy / far) * c),
            ],
            tilt,
          );
          mantaCanvas.style.transform = `translate(${left.toFixed(1)}px,${top.toFixed(1)}px)`;
        }
        mantaCanvas.style.visibility = held && !outside ? "visible" : "hidden";
        mantaCanvas.dataset.mantaActive = String(held && !outside);

        if (gone !== away) {
          away = gone;
          coverCanvas.style.visibility = gone ? "hidden" : "visible";
          handle.style.visibility = gone ? "hidden" : "visible";
        }
        if (!gone) {
          sheet.draw({ curl, time: frame.time, cloth });
          handle.style.transform = `translate(${tip[0].toFixed(1)}px,${tip[1].toFixed(1)}px)`;
        }
        const flat = gone
          ? []
          : flatPolygon({ ...curl, fold: curl.fold + 1.5 });
        cover.style.clipPath =
          flat.length > 2
            ? `polygon(${flat.map((p) => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(",")})`
            : "polygon(0 0,0 0,0 0)";

        // The letters continue on the paper, then become its title.
        const settle = input.still
          ? 0
          : clamp(
              (screens - plan.settle[0]) / (plan.settle[1] - plan.settle[0]),
            );
        settled += (settle - settled) * follow(delta, 9);
        if (Math.abs(settle - settled) < 0.0006) settled = settle;
        echo.style.setProperty("--settle", smooth(settled).toFixed(4));

        // Only the opened corner needs printing while the cover is on.
        const full = input.still || progress > 0.55 || pull > 0.3;
        const right = clamp((curl.fold - h * curl.n[1]) / curl.n[0], 0, w),
          bottom = clamp((curl.fold - w * curl.n[0]) / curl.n[1], 0, h);
        drawPrint(
          frame,
          input,
          print.clientWidth || w,
          print.clientHeight || h,
          full ? null : [right - 4, bottom - 4, w, h],
        );
      },
      dispose() {
        window.removeEventListener("pointermove", move);
        handle.removeEventListener("pointerdown", down);
        handle.removeEventListener("pointerup", up);
        handle.removeEventListener("pointercancel", up);
        sheet.dispose();
        engraving?.dispose();
        manta?.dispose();
      },
    };
  };
}
