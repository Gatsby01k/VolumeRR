"use client";

import { useRef, useState } from "react";
import { useStage } from "./gl/use-stage";
import { useBrief } from "./providers";
import type { StateId } from "./state-scene";

const states: { id: StateId; title: string; body: string }[] = [
  {
    id: "pending",
    title: "Pending",
    body: "An instruction is in progress. Its outcome is not yet known.",
  },
  {
    id: "unknown",
    title: "Unknown",
    body: "The result cannot be confirmed yet. The payment stays reserved and is never resent elsewhere until the outcome is established.",
  },
  {
    id: "confirmed",
    title: "Confirmed",
    body: "The agreed authoritative record confirms the outcome.",
  },
  {
    id: "attention",
    title: "Needs attention",
    body: "An exception needs investigation and an operating owner.",
  },
];

export function StateField() {
  const { reducedMotion: still } = useBrief();
  const canvas = useRef<HTMLCanvasElement>(null),
    pointer = useRef<[number, number, number]>([0, 0, 0]),
    current = useRef<StateId>("pending");
  const [state, setState] = useState<StateId>("pending");
  const redraw = useStage(
    canvas,
    () => import("./state-scene").then((module) => module.createStateField),
    (scene, frame) => {
      pointer.current[2] *= Math.exp(-frame.delta * 1.6);
      scene.draw(frame, {
        still,
        state: current.current,
        pointer: pointer.current,
      });
    },
    { still },
  );
  const active = states.find((item) => item.id === state)!;
  return (
    <div
      className="state-field"
      id="events"
      onPointerMove={(event) => {
        const box = canvas.current?.getBoundingClientRect();
        if (box && event.pointerType !== "touch")
          pointer.current = [
            event.clientX - box.left,
            event.clientY - box.top,
            1,
          ];
      }}
    >
      <canvas ref={canvas} aria-hidden="true" />
      <div className="wrap">
        <div className="state-tabs" role="group" aria-label="Payment states">
          {states.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={state === item.id}
              data-state={item.id}
              onClick={() => {
                current.current = item.id;
                setState(item.id);
                redraw();
              }}
            >
              {item.title}
            </button>
          ))}
        </div>
        <p className="state-text" role="status">
          <span key={state}>{active.body}</span>
        </p>
        <p className="small muted">
          Independent examples of states, not a transaction history.
        </p>
      </div>
    </div>
  );
}
