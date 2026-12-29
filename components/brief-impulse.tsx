"use client";

import { useEffect, useRef } from "react";

/** A spark that flies from Manta to the brief when something is added to it. */
export function BriefImpulse({
  sequence,
  enabled,
}: {
  sequence: number;
  enabled: boolean;
}) {
  const pulse = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!enabled || document.visibilityState !== "visible" || !pulse.current)
      return;
    const character = document.querySelector<HTMLElement>(
      '.manta[data-manta-active="true"]',
    );
    const destination = document.querySelector<HTMLElement>(
      ".brief-rail .button, .brief-preview .button",
    );
    if (!character || !destination) return;
    const from = character.getBoundingClientRect(),
      to = destination.getBoundingClientRect();
    if (
      to.top < 0 ||
      to.bottom > innerHeight ||
      from.bottom < 0 ||
      from.top > innerHeight
    )
      return;
    const x = from.left + from.width * 0.86,
      y = from.top + from.height * 0.56;
    const tx = to.left + 18,
      ty = to.top + to.height * 0.5;
    const flight = pulse.current.animate(
      [
        { transform: `translate(${x}px,${y}px) scale(.7)`, opacity: 0 },
        {
          transform: `translate(${x + (tx - x) * 0.36}px,${Math.min(y, ty) - 18}px) scale(1)`,
          opacity: 1,
          offset: 0.4,
        },
        { transform: `translate(${tx}px,${ty}px) scale(.3)`, opacity: 0 },
      ],
      { duration: 320, easing: "cubic-bezier(.16,1,.3,1)", fill: "both" },
    );
    return () => flight.cancel();
  }, [sequence, enabled]);
  return (
    <span ref={pulse} className="manta-brief-impulse" aria-hidden="true" />
  );
}
