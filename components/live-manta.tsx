"use client";

import { useEffect, useRef, useState } from "react";
import { usePreferences } from "./preferences";
import type { Companion, Feeling } from "./world/companion";

/** Where she stands, what is under her and where she looks when nothing happens. */
const places = {
  ending: { tone: 0, feeling: "calm", gaze: [-200, 60] },
  lost: { tone: 0, feeling: "lost", gaze: [-120, 40] },
} as const satisfies Record<
  string,
  { tone: number; feeling: Feeling; gaze: [number, number] }
>;
type MantaSlot = keyof typeof places;

const CONTROLS = "input,select,textarea,button,summary,a";

/**
 * Manta on a page without the world: the same body, drawn live on a canvas of
 * her own. A picture of her stands there until the drawing is ready, and stays
 * where nothing can be drawn.
 */
export function Manta({
  className = "",
  slot,
}: {
  className?: string;
  slot: MantaSlot;
}) {
  const { mantaVisible, reducedMotion } = usePreferences();
  return mantaVisible ? (
    <LiveManta className={className} slot={slot} reduced={reducedMotion} />
  ) : null;
}

function LiveManta({
  className,
  slot,
  reduced,
}: {
  className: string;
  slot: MantaSlot;
  reduced: boolean;
}) {
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    stage = useRef<Companion | null>(null);
  const [inView, setInView] = useState(false);
  // Once she has been near the window her drawing is made, and kept.
  const [wanted, setWanted] = useState(false);
  const [source, setSource] = useState<"picture" | "live" | "lost">("picture");
  const still = useRef(reduced);
  still.current = reduced;

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setWanted(true);
      },
      { rootMargin: "120px" },
    );
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!wanted) return;
    let gone = false;
    const element = canvas.current!;
    void import("./world/companion")
      .then(({ createCompanion }) =>
        gone
          ? null
          : createCompanion(element, {
              still: still.current,
              ...places[slot],
              gaze: [...places[slot].gaze],
            }),
      )
      .then((made) => {
        if (!made) return;
        if (gone) return made.dispose();
        stage.current = made;
        made.still(still.current);
        setSource("live");
      })
      .catch(() => !gone && setSource("lost"));
    return () => {
      gone = true;
    };
  }, [wanted, slot]);
  useEffect(() => {
    const element = canvas.current!;
    const lost = (event: Event) => {
      event.preventDefault();
      stage.current?.dispose();
      stage.current = null;
      setSource("lost");
    };
    element.addEventListener("webglcontextlost", lost);
    return () => {
      element.removeEventListener("webglcontextlost", lost);
      stage.current?.dispose();
      stage.current = null;
    };
  }, []);
  useEffect(() => stage.current?.still(reduced), [reduced, source]);

  // She looks at the control that has the focus, or at the pointer.
  useEffect(() => {
    if (source !== "live") return;
    const onFocus = (event: FocusEvent) => {
      const at = event.target;
      if (at instanceof Element && at.matches(CONTROLS))
        stage.current?.look(at);
    };
    const onMove = (event: PointerEvent) =>
      event.pointerType === "mouse" &&
      !still.current &&
      stage.current?.look(null);
    document.addEventListener("focusin", onFocus);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      document.removeEventListener("focusin", onFocus);
      window.removeEventListener("pointermove", onMove);
    };
  }, [source]);

  return (
    <div
      ref={root}
      aria-hidden="true"
      className={`manta live-manta ${className}`}
      data-manta-slot={slot}
      data-manta-active={inView}
      data-manta-source={source}
    >
      <img
        src="/brand/manta-live.webp"
        width="680"
        height="400"
        alt=""
        loading="lazy"
        draggable="false"
      />
      <canvas ref={canvas} />
    </div>
  );
}
