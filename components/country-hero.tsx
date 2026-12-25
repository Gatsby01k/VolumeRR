"use client";

import type { ReactNode } from "react";
import type { MarketId } from "./gl/relief";
import { Portraits } from "./portraits";

export function CountryPortrait({
  market,
  fallback,
}: {
  market: MarketId;
  fallback: ReactNode;
}) {
  return (
    <Portraits
      markets={[market]}
      className="country-portrait"
      fallback={fallback}
      compose={(w, h) =>
        h > w || w < 760
          ? {
              area: [0, h * 0.02, w, h * 0.98],
              fade: [-60, 1, h * 0.03, h * 0.05],
              sink: [h * 0.96, h * 0.04],
              gap: 5,
            }
          : {
              area: [w * 0.48, h * 0.1, w * 1.01, h * 1.0],
              fade: [w * 0.51, w * 0.06, 88, 14],
              gap: Math.max(5, Math.min(8, h / 150)),
            }
      }
    />
  );
}
