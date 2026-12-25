"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { MarketId } from "../gl/relief";
import { useStage } from "../gl/use-stage";
import { LocalTime } from "../local-time";
import { useBrief } from "../providers";
import { liftScreens, screensFor } from "./lift-plan";

export type LiftMarket = {
  id: MarketId;
  name: string;
  currency: string;
  stage: string;
  zone: string;
  city: string;
};

export function Lift({
  markets,
  note,
  portrait,
}: {
  markets: LiftMarket[];
  note: string;
  portrait: ReactNode;
}) {
  const { reducedMotion, mantaVisible, setShowcase } = useBrief();
  const root = useRef<HTMLElement>(null),
    sheet = useRef<HTMLCanvasElement>(null),
    held = useRef<number | null>(null);
  const [active, setActive] = useState(0);
  const [gl, setGl] = useState<"pending" | "ready" | "none">("pending");
  const still = reducedMotion;
  const ids = useRef(markets.map((market) => market.id));

  const redraw = useStage(
    sheet,
    () =>
      import("./lift-scene").then((module) => module.loadLift(root.current!)),
    (scene, frame) =>
      scene.draw(frame, {
        still,
        held: held.current,
        markets: ids.current,
        onMarket: setActive,
      }),
    {
      still,
      margin: "120% 0px",
      onReady: () => setGl("ready"),
      onFail: () => setGl("none"),
    },
  );

  useEffect(() => {
    setShowcase(true);
    const element = root.current!;
    const observer = new IntersectionObserver(([entry]) =>
      setShowcase(entry.isIntersecting),
    );
    observer.observe(element);
    const release = () => {
      held.current = null;
    };
    window.addEventListener("scroll", release, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", release);
      setShowcase(false);
    };
  }, [setShowcase]);

  const hold = (index: number | null) => {
    if (held.current === index) return;
    held.current = index;
    if (still || gl === "none") {
      if (index !== null) setActive(index);
      redraw();
    }
  };
  // Keyboard focus reaches both layers; the page follows it.
  const show = (screens: number) => {
    const element = root.current;
    if (!element || still || gl === "none") return;
    const top = element.getBoundingClientRect().top + window.scrollY;
    const at = (window.scrollY - top) / window.innerHeight;
    if (Math.abs(at - screens) > 0.3)
      window.scrollTo({
        top: top + screens * window.innerHeight,
        behavior: "instant",
      });
  };

  return (
    <section
      ref={root}
      className="lift"
      data-gl={gl}
      style={
        { "--screens": liftScreens(markets.length) } as React.CSSProperties
      }
    >
      <div className="lift-stage" data-part="stage">
        <div
          className="lift-cover dark"
          data-part="cover"
          onFocus={(event) => {
            if (event.target.matches(":focus-visible")) show(0);
          }}
        >
          <h1 className="shout" data-part="title">
            <span>
              <span>Move</span> <span>value.</span>
            </span>{" "}
            <span>
              <span>Open</span> <span>markets.</span>
            </span>
          </h1>
          <div className="lift-intro">
            <p className="lead">
              Pay-ins, payouts and settlement. Built around local markets.
            </p>
            <div className="lift-actions" data-part="actions">
              <Link className="button" href="/markets">
                Explore markets
              </Link>
              <Link className="link-line" href="/contact">
                Discuss your flow
              </Link>
            </div>
          </div>
        </div>

        <div className="lift-paper paper">
          <div className="lift-print" aria-hidden="true">
            <canvas data-part="print" />
          </div>
          <div className="lift-flat" aria-hidden="true">
            {portrait}
          </div>
          <div
            className="city-mark lift-city"
            data-part="city"
            aria-hidden="true"
          >
            <i />
            <span>
              {markets[active].city}{" "}
              <LocalTime key={markets[active].id} zone={markets[active].zone} />
            </span>
          </div>
          <p className="lift-echo shout" data-part="echo" aria-hidden="true">
            <span>
              <span>Move</span> <span>value.</span>
            </span>{" "}
            <span>
              <span>Open</span> <span>markets.</span>
            </span>
          </p>
          <div className="lift-markets" data-part="markets">
            <h2>One corridor at a time.</h2>
            <ul onPointerLeave={() => hold(null)}>
              {markets.map((market, i) => (
                <li key={market.id}>
                  <Link
                    href={`/markets/${market.id}`}
                    data-active={active === i}
                    onPointerMove={(event) => {
                      if (event.pointerType !== "touch") hold(i);
                    }}
                    onFocus={(event) => {
                      if (event.target.matches(":focus-visible"))
                        show(screensFor(i));
                    }}
                  >
                    <span className="lift-name">{market.name}</span>{" "}
                    <span className="lift-code">{market.currency}</span>{" "}
                    <span className="lift-meta">
                      <span>{market.stage}</span>{" "}
                      <span>
                        <LocalTime zone={market.zone} /> in {market.city}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="small muted">{note}</p>
          </div>
        </div>

        <canvas
          ref={sheet}
          className="lift-sheet"
          data-part="sheet"
          aria-hidden="true"
        />
        <span className="lift-fold" aria-hidden="true" />
        <canvas
          className="manta lift-manta"
          data-part="manta"
          data-manta-slot="lift"
          hidden={!mantaVisible}
          aria-hidden="true"
        />
        <span className="lift-handle" data-part="handle" aria-hidden="true" />
      </div>
    </section>
  );
}
