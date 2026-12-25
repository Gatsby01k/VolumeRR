"use client";

import { useEffect, useState } from "react";
import type { MarketId } from "./gl/relief";
import { Portraits } from "./portraits";

const order: MarketId[] = ["ghana", "peru", "tanzania"];

/** Open water with nothing charted, until a market comes up after a while. */
export function OpenWater() {
  const [found, setFound] = useState<MarketId[]>([]);
  useEffect(() => {
    let i = 0;
    const timer = setInterval(() => {
      setFound(i % 2 ? [] : [order[(i / 2) % order.length]]);
      i++;
    }, 3200);
    return () => clearInterval(timer);
  }, []);
  return (
    <Portraits
      markets={found}
      className="open-water"
      labels={false}
      compose={(w, h) =>
        w > h
          ? {
              area: [w * 0.52, h * 0.1, w * 0.98, h * 0.98],
              fade: [-60, 1, 88, 14],
              gap: 7,
            }
          : {
              area: [0, h * 0.42, w, h * 0.98],
              fade: [-60, 1, 76, 12],
              gap: 6,
            }
      }
    />
  );
}
