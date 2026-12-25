"use client";

import { useEffect, useMemo, useRef } from "react";
import type { FlowId } from "@/contracts/content-model";
import { countries, products } from "@/lib/registry";
import type { MarketId } from "./gl/relief";
import { useStage } from "./gl/use-stage";
import { rosette } from "./guilloche";

type Scope = { marketIds: string[]; flowIds: FlowId[]; industry?: string };

/** The brief, printed. Every choice engraves more of the sheet. */
export function EngravedNote({
  scope,
  still,
  className = "",
  children,
}: {
  scope: Scope;
  still: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    markets = useRef<MarketId[]>([]);
  markets.current = countries
    .filter((country) => scope.marketIds.includes(country.id))
    .map((country) => country.id as MarketId);
  const chosen = countries.filter((c) => scope.marketIds.includes(c.id)),
    flows = products.filter((p) => scope.flowIds.includes(p.id));

  const redraw = useStage(
    canvas,
    () => import("./gl/panels").then((module) => module.createPanels),
    (scene, { width: w, height: h, ...frame }) => {
      const text = w < 480 ? 0.45 : 0.36;
      scene.draw(
        { width: w, height: h, ...frame },
        {
          still,
          markets: markets.current,
          area: [w * text, 0, w, h],
          fade: [w * (text + 0.03), w * 0.045, -60, 1],
        },
      );
    },
    { still, margin: "20% 0px" },
  );
  const key = markets.current.join();
  useEffect(redraw, [redraw, key]);

  // The sheet leans towards the pointer, as if held in the hand.
  useEffect(() => {
    const element = root.current;
    if (!element || still || !matchMedia("(hover: hover)").matches) return;
    let frame = 0;
    const move = (event: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const box = element.getBoundingClientRect();
        if (box.bottom < 0 || box.top > innerHeight) return;
        const x = (event.clientX - box.left - box.width / 2) / innerWidth,
          y = (event.clientY - box.top - box.height / 2) / innerHeight;
        element.style.setProperty("--lean-y", `${(x * 11).toFixed(2)}deg`);
        element.style.setProperty("--lean-x", `${(-y * 9).toFixed(2)}deg`);
        element.style.setProperty("--sheen", `${(50 + x * 90).toFixed(1)}%`);
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
    };
  }, [still]);

  const rings = useMemo(
    () =>
      products.map((product, i) => ({
        id: product.id,
        d: rosette({ radius: 30 + i * 27, depth: 13, petals: 6 + i * 5 }),
        petals: 6 + i * 5,
        copies: 5,
      })),
    [],
  );
  return (
    <div className={`note-frame ${className}`} ref={root}>
      <div className="note paper">
        <canvas ref={canvas} className="note-print" aria-hidden="true" />
        <div className="note-text">
          <p className="note-kind">Payment brief</p>
          <p className="note-codes" data-count={chosen.length}>
            {chosen.length ? (
              chosen.map((country) => (
                <span key={country.id}>{country.currency}</span>
              ))
            ) : (
              <span className="note-blank">Choose a market</span>
            )}
          </p>
          <p className="note-flows">
            {flows.map((flow) => (
              <span key={flow.id}>{flow.title}</span>
            ))}
            {!flows.length && <span className="note-blank">and a product</span>}
          </p>
          <p className="note-fine">
            {scope.industry && `${scope.industry}. `}For discussion. Not a
            payment instrument or an offer of availability.
          </p>
        </div>
        <svg
          className="note-seal"
          viewBox="-104 -104 208 208"
          aria-hidden="true"
          data-count={flows.length}
        >
          <circle r="102" />
          {rings.map((ring) => (
            <g
              key={ring.id}
              data-on={scope.flowIds.includes(ring.id)}
              className="note-ring"
            >
              {Array.from({ length: ring.copies }, (_, i) => (
                <path
                  key={i}
                  d={ring.d}
                  pathLength="1"
                  transform={`rotate(${((i * 360) / ring.copies / ring.petals).toFixed(2)})`}
                />
              ))}
            </g>
          ))}
        </svg>
        <i className="note-sheen" aria-hidden="true" />
      </div>
      {children}
    </div>
  );
}
