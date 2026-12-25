"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import { compiled, release } from "./core";

export type StageFrame = {
  width: number;
  height: number;
  /** Seconds since the scene started, and since the previous frame. */
  time: number;
  delta: number;
  /** Canvas pixels per CSS pixel in use. */
  ratio: number;
};
type Disposable = { dispose: () => void };

const STEPS = [2, 1.5, 1.2, 1];

/**
 * Runs a WebGL scene only while it can be seen. The code is loaded when the
 * canvas comes near the viewport, the resolution follows what the device can
 * draw, and with reduced motion a single frame is drawn instead of a loop.
 */
export function useStage<T extends Disposable>(
  canvas: RefObject<HTMLCanvasElement | null>,
  load: () => Promise<(canvas: HTMLCanvasElement) => T | null>,
  draw: (scene: T, frame: StageFrame) => void,
  options: {
    still?: boolean;
    margin?: string;
    cap?: number;
    onReady?: () => void;
    onFail?: () => void;
  } = {},
) {
  const latest = useRef({ draw, options });
  latest.current = { draw, options };
  const request = useRef<() => void>(() => {});
  const still = !!options.still;
  const loader = useRef(load);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let scene: T | null = null;
    let state: "idle" | "loading" | "ready" | "failed" = "idle";
    let near = false,
      gone = false,
      frame = 0,
      started = 0,
      previous = 0,
      seen = 0,
      late = 0,
      quality = 0;

    const fit = () => {
      const cap = Math.min(latest.current.options.cap ?? 2, STEPS[quality]);
      const ratio = Math.min(window.devicePixelRatio || 1, cap);
      const width = Math.max(1, Math.round(element.clientWidth * ratio)),
        height = Math.max(1, Math.round(element.clientHeight * ratio));
      if (element.width !== width || element.height !== height) {
        element.width = width;
        element.height = height;
      }
    };
    const paint = (now: number) => {
      if (!scene || !element.clientWidth) return;
      if (!started) started = now;
      const delta = previous ? Math.min(0.05, (now - previous) / 1000) : 0;
      previous = now;
      fit();
      latest.current.draw(scene, {
        width: element.clientWidth,
        height: element.clientHeight,
        time: (now - started) / 1000,
        delta,
        ratio: element.width / element.clientWidth,
      });
    };
    const loop = (now: number) => {
      frame = 0;
      if (previous) {
        // When a third of the last frames came late, the resolution steps down.
        seen++;
        if (now - previous > 26) late++;
        if (seen === 48) {
          if (late > 15 && quality < STEPS.length - 1) quality++;
          seen = late = 0;
        }
      }
      paint(now);
      run();
    };
    const run = () => {
      if (frame || gone || !near || state !== "ready" || document.hidden)
        return;
      if (latest.current.options.still) return;
      frame = requestAnimationFrame(loop);
    };
    const once = () => {
      if (gone || state !== "ready" || !near) return;
      if (latest.current.options.still)
        requestAnimationFrame((now) => !gone && paint(now));
      else run();
    };
    request.current = once;
    const start = () => {
      if (state !== "idle") return;
      state = "loading";
      loader
        .current()
        .then(async (create) => {
          scene = create(element);
          if (gone) return void scene?.dispose();
          if (!scene) throw new Error("WebGL2 unavailable");
          await compiled();
          if (gone) return;
          state = "ready";
          paint(performance.now());
          latest.current.options.onReady?.();
          once();
        })
        .catch(() => {
          if (gone) return;
          state = "failed";
          scene?.dispose();
          scene = null;
          latest.current.options.onFail?.();
        });
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting;
        if (near) {
          start();
          previous = 0;
          once();
        }
      },
      { rootMargin: latest.current.options.margin ?? "30% 0px" },
    );
    observer.observe(element);
    const resize = new ResizeObserver(once);
    resize.observe(element);
    const visible = () => {
      previous = 0;
      once();
    };
    const lost = (event: Event) => {
      event.preventDefault();
      if (gone) return;
      state = "failed";
      scene = null;
      latest.current.options.onFail?.();
    };
    document.addEventListener("visibilitychange", visible);
    element.addEventListener("webglcontextlost", lost);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      document.removeEventListener("visibilitychange", visible);
      element.removeEventListener("webglcontextlost", lost);
      const left = scene;
      if (left) release(element, () => left.dispose());
      scene = null;
    };
  }, [canvas]);

  useEffect(() => {
    request.current();
  }, [still]);

  return useCallback(() => request.current(), []);
}
