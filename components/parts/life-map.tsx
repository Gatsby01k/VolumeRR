"use client";

import { useState } from "react";
import { life, lifeById, type LifeId } from "@/lib/life";

const W = 1200,
  H = 470;
const at = (id: LifeId) => ({
  x: (lifeById[id].x / 100) * W,
  y: (lifeById[id].y / 100) * H,
});
/** A stretch of rail between two stations: level, sloping, level. */
function stretch(from: LifeId, to: LifeId) {
  const a = at(from),
    b = at(to);
  if (Math.abs(a.y - b.y) < 2) return `M${a.x} ${a.y}H${b.x}`;
  if (Math.abs(a.x - b.x) < 2) return `M${a.x} ${a.y}V${b.y}`;
  const mid = (a.x + b.x) / 2;
  return `M${a.x} ${a.y}C${mid} ${a.y} ${mid} ${b.y} ${b.x} ${b.y}`;
}
const ways = life.flatMap((state) =>
  state.next.map((next) => ({
    id: `${state.id}-${next}`,
    from: state.id,
    to: next,
    d: stretch(state.id, next),
  })),
);

/** The states of a payment as stations. Choosing one lights the ways out. */
export function LifeMap() {
  const [here, setHere] = useState<LifeId>("unknown");
  const state = lifeById[here];
  const open = ways.filter((way) => way.from === here);
  return (
    <div className="life">
      <div className="life-map">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <g className="life-bed">
            {ways.map((way) => (
              <path key={way.id} d={way.d} />
            ))}
          </g>
          <g className="life-lit">
            {open.map((way) => (
              <path key={way.id} d={way.d} />
            ))}
          </g>
        </svg>
        <ul>
          {life.map((item) => (
            <li
              key={item.id}
              style={
                {
                  "--x": `${item.x}%`,
                  "--y": `${item.y}%`,
                } as React.CSSProperties
              }
            >
              <button
                aria-pressed={item.id === here}
                data-next={state.next.includes(item.id)}
                onClick={() => setHere(item.id)}
              >
                {item.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="life-text" aria-live="polite">
        <div key={state.id}>
          <h3>{state.name}</h3>
          <p className="lead">{state.means}</p>
          <dl>
            <div>
              <dt>You</dt>
              <dd>{state.you}</dd>
            </div>
            <div>
              <dt>It may become</dt>
              <dd>
                {state.next.length
                  ? state.next.map((next) => lifeById[next].name).join(", ")
                  : "Nothing else"}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
