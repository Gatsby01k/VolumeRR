"use client";

import { useEffect, useRef, useState } from "react";
import type { CompanionState } from "@/contracts/content-model";
import type { Companion, Feeling } from "./world/companion";

/** Where she stands, what is under her and where she looks when nothing happens. */
const places = {
  rail: { tone: 0, feeling: "calm", gaze: [-60, 70] },
  form: { tone: 0, feeling: "calm", gaze: [-190, 90] },
  receipt: { tone: 1, feeling: "calm", gaze: [-150, 120] },
  ending: { tone: 0, feeling: "calm", gaze: [-200, 60] },
  lost: { tone: 0, feeling: "lost", gaze: [-120, 40] },
} as const satisfies Record<
  string,
  { tone: number; feeling: Feeling; gaze: [number, number] }
>;
export type MantaSlot = keyof typeof places;

const CONTROLS = "input,select,textarea,button,summary,a";

/**
 * Manta outside the home page: the same body, drawn live on a canvas of her
 * own. A picture of her stands there until the drawing is ready, and stays
 * where nothing can be drawn.
 */
export function LiveManta({
  state,
  sequence,
  className = "",
  slot,
  reduced,
  countryId,
  onPresence,
}: {
  state: CompanionState;
  sequence: number;
  className?: string;
  slot: MantaSlot;
  reduced: boolean;
  countryId?: string;
  onPresence?: (visible: boolean) => void;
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
        onPresence?.(entry.isIntersecting);
      },
      { rootMargin: "120px" },
    );
    observer.observe(root.current!);
    return () => {
      observer.disconnect();
      onPresence?.(false);
    };
  }, [onPresence]);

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

  // She looks at the field that is being filled in, or at the pointer.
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

  // What happens on the page, in her words.
  useEffect(() => {
    const her = stage.current;
    if (source !== "live" || !her) return;
    if (state === "brief_added" || state === "enquiry_received") her.cheer();
    if (state === "explore" && countryId)
      her.look(
        document.querySelector(`[data-market-id="${CSS.escape(countryId)}"]`),
      );
    const settle = () => her.feel(places[slot].feeling);
    if (state !== "attention") return settle();
    her.feel("worried");
    her.look(document.querySelector(".error-summary"));
    // The state itself is over in a moment; she needs longer to get over it.
    const over = setTimeout(settle, 2600);
    return () => clearTimeout(over);
    // A new `sequence` is a new event, even when it is of the same kind.
  }, [source, sequence, slot]);

  return (
    <div
      ref={root}
      aria-hidden="true"
      className={`manta live-manta ${className}`}
      data-manta-slot={slot}
      data-manta-state={state}
      data-manta-sequence={sequence}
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
