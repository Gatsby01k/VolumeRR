"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CompanionState } from "@/contracts/content-model";
import type { RevealPhase } from "@/lib/domain/companion";
import {
  clipDuration,
  restPose,
  sampleManta,
  type MantaAction,
} from "@/lib/manta/motion";

export type MantaSlot = "hero" | "rail" | "form" | "receipt" | "market";
type Renderer = Awaited<
  ReturnType<(typeof import("@/lib/manta/renderer"))["createMantaRenderer"]>
>;

export function MantaSprite({
  state,
  sequence,
  phase = "ready",
  revealStartedAt = 0,
  revealConsumed = false,
  className = "",
  slot = "hero",
  lazy = false,
  reduced,
  onPresence,
  onReveal,
  onUnavailable,
  countryId,
}: {
  state: CompanionState;
  sequence: number;
  phase?: RevealPhase;
  revealStartedAt?: number;
  revealConsumed?: boolean;
  className?: string;
  slot?: MantaSlot;
  /** For an instance that starts far below the first screen. */
  lazy?: boolean;
  reduced: boolean;
  onPresence?: (visible: boolean) => void;
  onReveal?: () => number | null;
  onUnavailable?: () => void;
  countryId?: string;
}) {
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<Renderer | null>(null);
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    const b = element.getBoundingClientRect();
    const visible = b.bottom > 0 && b.top < innerHeight;
    setInView(visible);
    onPresence?.(visible);
    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting);
      onPresence?.(entry.isIntersecting);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      onPresence?.(false);
    };
  }, [onPresence]);
  useEffect(() => {
    const update = () => setPageVisible(document.visibilityState === "visible");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  const active = inView && pageVisible;
  useEffect(() => {
    if (
      !active ||
      reduced ||
      failed ||
      renderer.current ||
      !canvas.current ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    let cancelled = false;
    const element = canvas.current;
    void import("@/lib/manta/renderer")
      .then((module) =>
        cancelled ? null : module.createMantaRenderer(element),
      )
      .then((instance) => {
        if (!instance) return;
        if (cancelled) {
          instance.dispose();
          return;
        }
        renderer.current = instance;
        const intro =
          slot === "hero" && (innerWidth < 600 || innerWidth >= 1280)
            ? onReveal?.()
            : null;
        instance.draw(intro != null ? sampleManta("reveal", 0) : restPose);
        setLoaded(true);
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
          onUnavailable?.();
        }
      });
    return () => {
      cancelled = true;
    };
  }, [active, reduced, failed, onUnavailable, onReveal, slot]);
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const lost = (event: Event) => {
      event.preventDefault();
      setFailed(true);
      setLoaded(false);
      onUnavailable?.();
    };
    element.addEventListener("webglcontextlost", lost);
    return () => element.removeEventListener("webglcontextlost", lost);
  }, [onUnavailable]);
  useEffect(
    () => () => {
      renderer.current?.dispose();
      renderer.current = null;
    },
    [],
  );
  useEffect(() => {
    if (
      slot === "hero" &&
      loaded &&
      active &&
      !reduced &&
      (innerWidth < 600 || innerWidth >= 1280)
    )
      onReveal?.();
  }, [slot, loaded, active, reduced, onReveal]);
  const revealing = slot === "hero" && phase !== "ready";
  const action: MantaAction = revealing ? "reveal" : state;
  useEffect(() => {
    const instance = renderer.current;
    if (!instance || !loaded) return;
    if (!active || reduced) {
      instance.draw(restPose);
      return;
    }
    const start = revealing ? revealStartedAt : performance.now();
    const target =
      action === "attention"
        ? document.querySelector(".error-summary")
        : action === "brief_added"
          ? document.querySelector(".brief-rail .button,.brief-preview .button")
          : countryId
            ? document.querySelector(
                `[data-market-id="${CSS.escape(countryId)}"],[data-manta-target="${CSS.escape(countryId)}"]`,
              )
            : null;
    let direction: [number, number] = [0.016, -0.016];
    if (target && root.current) {
      const a = root.current.getBoundingClientRect(),
        b = target.getBoundingClientRect();
      const dx = b.left + b.width * 0.5 - (a.left + a.width * 0.5),
        dy = b.top + b.height * 0.5 - (a.top + a.height * 0.4),
        distance = Math.hypot(dx, dy) || 1;
      const angle =
        slot !== "hero" || innerWidth < 1280
          ? Math.PI / 9
          : (65 * Math.PI) / 180;
      const c = Math.cos(angle),
        s = Math.sin(angle);
      direction = [
        (dx / distance) * c - (dy / distance) * s,
        -((dx / distance) * s + (dy / distance) * c),
      ];
    }
    let frame = 0;
    const draw = (now: number) => {
      const elapsed = now - start;
      instance.draw(sampleManta(action, elapsed), direction);
      if (elapsed < clipDuration[action]) frame = requestAnimationFrame(draw);
    };
    draw(performance.now());
    const resize = new ResizeObserver(() =>
      instance.draw(sampleManta(action, performance.now() - start), direction),
    );
    if (root.current) resize.observe(root.current);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
    };
  }, [
    loaded,
    active,
    reduced,
    action,
    sequence,
    revealStartedAt,
    revealing,
    countryId,
    slot,
  ]);
  const usesMesh = loaded && !reduced && !failed;
  return (
    <div
      ref={root}
      aria-hidden="true"
      className={`manta manta-v3 ${className}`}
      data-manta-slot={slot}
      data-manta-state={state}
      data-manta-sequence={sequence}
      data-manta-stage={slot === "hero" ? phase : "ready"}
      data-manta-active={active}
      data-manta-source={usesMesh ? "mesh" : "poster"}
      data-manta-pending={
        slot === "hero" && !revealConsumed && !loaded && !failed && !reduced
      }
    >
      <div className="manta-body">
        <img
          className="manta-static-poster"
          src="/brand/manta-ready-v3.webp"
          width="512"
          height="512"
          alt=""
          loading={lazy ? "lazy" : undefined}
          draggable="false"
        />
        <canvas
          ref={canvas}
          className="manta-surface"
          width="512"
          height="512"
        />
      </div>
    </div>
  );
}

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
    const compact = character.dataset.mantaSlot !== "hero" || innerWidth < 1280;
    const x = from.left + from.width * (compact ? 0.947 : 0.89),
      y = from.top + from.height * (compact ? 0.599 : 0.25);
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
