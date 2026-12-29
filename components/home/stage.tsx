"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { amountText, type PayState } from "@/lib/simulation";
import { useBrief } from "../providers";
import type { Signal, World } from "../world/world";
import { useCinema } from "./cinema";
import { homeRoute } from "./route";
import { useVisit } from "./visit";

const signals: Record<PayState, Signal> = {
  ready: "waiting",
  asked: "waiting",
  approving: "approving",
  confirmed: "paid",
  settled: "paid",
  declined: "declined",
  unknown: "unknown",
  closed_unpaid: "closed",
};

/** Holds the page's sections and the two canvases the rail is drawn on. */
export function Stage({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLCanvasElement>(null);
  const front = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const { reducedMotion, mantaVisible } = useBrief();
  const { payment, state, phone } = useVisit();
  const { watching } = useCinema();
  const label = {
    amount: amountText(payment.amount).replace(/\.00$/, ""),
    currency: payment.currency,
  };
  const signal: Signal =
    state === "approving" && phone === "approved" ? "approved" : signals[state];
  const latest = useRef({ label, signal, reducedMotion, mantaVisible });
  latest.current = { label, signal, reducedMotion, mantaVisible };

  useEffect(() => {
    let gone = false;
    const element = root.current!;
    const begin = async () => {
      try {
        const { createWorld } = await import("../world/world");
        if (gone) return;
        const now = latest.current;
        const made = await createWorld({
          root: element,
          back: back.current!,
          front: front.current!,
          screen: element.querySelector<HTMLElement>("[data-screen]"),
          route: homeRoute,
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
        if (!gone) element.dataset.world = "flat";
      }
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
  }, []);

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
  // The film covers the page: nothing is drawn behind it.
  useEffect(() => {
    world.current?.rest(watching);
  }, [watching]);

  return (
    <div className="world" ref={root}>
      <canvas className="world-back" ref={back} aria-hidden="true" />
      {children}
      <canvas className="world-front" ref={front} aria-hidden="true" />
    </div>
  );
}
