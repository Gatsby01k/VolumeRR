"use client";

import { useEffect, useState } from "react";

/** The time of day in a market, or where the visitor is. Filled in there. */
export function LocalTime({ zone }: { zone?: string }) {
  const [time, setTime] = useState("");
  useEffect(() => {
    const format = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      hour: "2-digit",
      minute: "2-digit",
    });
    const tick = () => setTime(format.format(new Date()));
    tick();
    const timer = setInterval(tick, 5000);
    return () => clearInterval(timer);
  }, [zone]);
  return (
    <span className="local-time num" data-ready={!!time}>
      {time || "00:00"}
    </span>
  );
}
