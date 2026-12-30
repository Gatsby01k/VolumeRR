"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePreferences } from "../preferences";
import type { Stop } from "./route";
import type { Label, Signal, World } from "./world";

/**
 * A stretch of page with the live rail in it. It holds the sections and the
 * two canvases, one under the text and one above it.
 */
export function RailStage({
  route,
  label,
  signal,
  resting = false,
  zoom,
  onLive,
  className = "",
  children,
}: {
  /** Where the rail runs, for a page of this width. */
  route: (width: number) => Stop[];
  /** What is printed on the parcel. */
  label: Label;
  signal: Signal;
  /** Something else covers the page: nothing is drawn. */
  resting?: boolean;
  /** How much larger than on the home page the rail and the parcel are. */
  zoom?: number;
  /** The drawing stands, or it never will: the opening begins. */
  onLive?: () => void;
  className?: string;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLCanvasElement>(null);
  const front = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const { reducedMotion, mantaVisible } = usePreferences();
  const now = { label, signal, reducedMotion, mantaVisible, onLive };
  const latest = useRef(now);
  latest.current = now;

  useEffect(() => {
    let gone = false;
    const element = root.current!;
    const begin = async () => {
      try {
        const { createWorld } = await import("./world");
        if (gone) return;
        const now = latest.current;
        const made = await createWorld({
          root: element,
          back: back.current!,
          front: front.current!,
          screen: element.querySelector<HTMLElement>("[data-screen]"),
          route,
          zoom,
          still: now.reducedMotion,
          manta: now.mantaVisible,
          label: now.label,
          signal: now.signal,
        });
        if (gone) return made.dispose();
        world.current = made;
        const then = latest.current;
        made.still(then.reducedMotion);
        made.manta(then.mantaVisible);
        made.label(then.label);
        made.signal(then.signal);
        element.dataset.world = "live";
      } catch {
        if (gone) return;
        element.dataset.world = "flat";
      }
      latest.current.onLive?.();
    };
    // The words come first; the drawing follows once the page has settled.
    const idle =
      "requestIdleCallback" in window
        ? requestIdleCallback(() => void begin(), { timeout: 900 })
        : (setTimeout(() => void begin(), 200) as unknown as number);
    const lost = (event: Event) => {
      event.preventDefault();
      world.current?.dispose();
      world.current = null;
      element.dataset.world = "flat";
    };
    const sheets = [back.current!, front.current!];
    sheets.forEach((s) => s.addEventListener("webglcontextlost", lost));
    return () => {
      gone = true;
      if ("cancelIdleCallback" in window) cancelIdleCallback(idle);
      else clearTimeout(idle);
      sheets.forEach((s) => s.removeEventListener("webglcontextlost", lost));
      world.current?.dispose();
      world.current = null;
    };
  }, [route, zoom]);

  const { amount, currency } = label;
  useEffect(() => {
    world.current?.label({ amount, currency });
  }, [amount, currency]);
  useEffect(() => {
    world.current?.signal(signal);
  }, [signal]);
  useEffect(() => {
    world.current?.still(reducedMotion);
  }, [reducedMotion]);
  useEffect(() => {
    world.current?.manta(mantaVisible);
  }, [mantaVisible]);
  useEffect(() => {
    world.current?.rest(resting);
  }, [resting]);

  return (
    <div className={`world ${className}`} ref={root}>
      <canvas className="world-back" ref={back} aria-hidden="true" />
      {children}
      <canvas className="world-front" ref={front} aria-hidden="true" />
    </div>
  );
}
