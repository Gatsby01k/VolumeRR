"use client";

import { useEffect, useState } from "react";
import { reliefs, type MarketId } from "./gl/relief";
import { sunOver } from "./gl/sun";

/** Says what light the portrait is printed in. True at the moment of reading. */
export function SunNote({ market }: { market: MarketId }) {
  const [light, setLight] = useState("");
  useEffect(() => {
    const read = () => {
      const { city, cityName } = reliefs[market];
      const { altitude } = sunOver(new Date(), city[0], city[1]);
      setLight(
        altitude > 6
          ? `The sun stands ${Math.round(altitude)}° over ${cityName} and lights this print.`
          : altitude > -6
            ? `The light is low over ${cityName} right now, and so are the shadows here.`
            : `It is dark in ${cityName} right now, so this print is heavy with ink.`,
      );
    };
    read();
    const timer = setInterval(read, 60000);
    return () => clearInterval(timer);
  }, [market]);
  return (
    <p className="sun-note small muted" data-ready={!!light}>
      {light || "Printed in the light over the city."}
    </p>
  );
}
