"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { countries } from "@/lib/registry";
import { reliefs, type MarketId } from "./gl/relief";
import type { PanelsInput } from "./gl/panels";
import { useStage } from "./gl/use-stage";
import { LocalTime } from "./local-time";
import { useBrief } from "./providers";

/** Engraved portraits of markets, lit by the sun that is over them now. */
export function Portraits({
  markets,
  className = "",
  compose,
  labels = true,
  fallback,
}: {
  markets: MarketId[];
  className?: string;
  /** Places the portraits inside the canvas. */
  compose?: (width: number, height: number) => Partial<PanelsInput>;
  labels?: boolean;
  /** Shown without WebGL and without JavaScript. */
  fallback?: ReactNode;
}) {
  const { reducedMotion: still } = useBrief();
  const canvas = useRef<HTMLCanvasElement>(null),
    marks = useRef<Partial<Record<MarketId, HTMLSpanElement | null>>>({}),
    pointer = useRef<[number, number, number]>([0, 0, 0]),
    current = useRef(markets);
  current.current = markets;
  const [state, setState] = useState<"pending" | "ready" | "none">("pending");
  const redraw = useStage(
    canvas,
    () => import("./gl/panels").then((module) => module.createPanels),
    (scene, frame) => {
      const { width, height } = frame;
      pointer.current[2] *= Math.exp(-frame.delta * 1.5);
      scene.draw(frame, {
        still,
        markets: current.current,
        pointer: pointer.current,
        ...compose?.(width, height),
        onPlaces: (places) => {
          for (const id of Object.keys(marks.current) as MarketId[]) {
            const mark = marks.current[id];
            if (!mark) continue;
            const at = places.find((item) => item.id === id);
            mark.style.setProperty("--show", at ? at.show.toFixed(3) : "0");
            if (!at) continue;
            mark.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px)`;
            mark.dataset.side = at.x > width - 190 ? "left" : "right";
            mark.dataset.bare = String(width / places.length < 250);
          }
        },
      });
    },
    {
      still,
      onReady: () => setState("ready"),
      onFail: () => setState("none"),
    },
  );
  const key = markets.join();
  useEffect(redraw, [redraw, key]);
  return (
    <div
      className={`portraits ${className}`}
      data-gl={state}
      aria-hidden="true"
      onPointerMove={(event) => {
        if (event.pointerType === "touch") return;
        const box = event.currentTarget.getBoundingClientRect();
        pointer.current = [
          event.clientX - box.left,
          event.clientY - box.top,
          1,
        ];
      }}
    >
      <canvas ref={canvas} />
      {labels &&
        countries.map((country) => (
          <span
            key={country.id}
            className="city-mark"
            ref={(element) => {
              marks.current[country.id as MarketId] = element;
            }}
          >
            <i />
            <span>
              {reliefs[country.id as MarketId].cityName}{" "}
              <LocalTime zone={country.timeZone} />
            </span>
          </span>
        ))}
      {fallback && <div className="portraits-flat">{fallback}</div>}
    </div>
  );
}
