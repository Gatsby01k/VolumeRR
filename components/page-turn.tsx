"use client";

import { useEffect, ViewTransition, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useBrief } from "./providers";

// Following a link pulls the old page off like a cover and shows the next one
// underneath. The fold is the line x * COS + y * SIN = --turn-at, drawn in
// styles/turn.css. The browser's own Back stays instant.
const COS = 0.848,
  SIN = 0.53;

function turn() {
  const far = innerWidth * COS + innerHeight * SIN + 2,
    flap = Math.min(far * 0.32, 520);
  const move = document.documentElement.animate(
    {
      "--turn-at": [`${far}px`, "0px"],
      "--turn-flap": ["0px", `${flap}px`],
    },
    {
      pseudoElement: "::view-transition",
      duration: 860,
      easing: "cubic-bezier(.6,.02,.18,1)",
      fill: "both",
    },
  );
  move.finished.then(
    () => setTimeout(() => move.cancel(), 80),
    () => {},
  );
}

export function PageTurn({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { reducedMotion } = useBrief();
  useEffect(() => {
    // Named by hand, the picture of the whole screen is one React leaves alone.
    document.documentElement.style.viewTransitionName = "root";
  }, []);
  useEffect(() => {
    // The drawings of the next page are ready before they are needed.
    const warm = () => {
      void import("./gl/panels");
      void import("./state-scene");
    };
    if (!("requestIdleCallback" in window)) {
      const timer = setTimeout(warm, 4000);
      return () => clearTimeout(timer);
    }
    const idle = requestIdleCallback(warm, { timeout: 8000 });
    return () => cancelIdleCallback(idle);
  }, []);
  // The browser takes a picture of the screen before and after the change. The
  // cue is only what React needs to see leaving to ask for them.
  return (
    <>
      <ViewTransition
        key={`cue ${path}`}
        default="none"
        enter="none"
        exit={reducedMotion ? "none" : "page-cue"}
        onExit={turn}
      >
        <i className="page-cue" aria-hidden="true" />
      </ViewTransition>
      <div className="page" key={path}>
        {children}
      </div>
    </>
  );
}
