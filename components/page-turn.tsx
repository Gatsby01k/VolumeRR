"use client";

import { useEffect, ViewTransition, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { usePreferences } from "./preferences";

// Following a link sends one stretch of the rail up the screen. Above it is the
// old page, below it the new one. The edge is --turn-at, drawn in
// styles/turn.css. The browser's own Back stays instant.
function turn() {
  const rail = Math.min(innerHeight * 0.34, 380),
    skin = 60;
  const move = document.documentElement.animate(
    {
      "--turn-at": [`${innerHeight + skin}px`, `${-rail - skin}px`],
      "--turn-x": ["-60%", "160%"],
    },
    {
      pseudoElement: "::view-transition",
      duration: 820,
      easing: "cubic-bezier(.62,.02,.22,1)",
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
  const { reducedMotion } = usePreferences();
  useEffect(() => {
    // Named by hand, the picture of the whole screen is one React leaves alone.
    document.documentElement.style.viewTransitionName = "root";
  }, []);
  // Only a link to a place on the same page glides there. If the page did so
  // always, Back would run through everything above the reader's place.
  useEffect(() => {
    const { dataset } = document.documentElement;
    let timer = 0;
    const press = ({ target }: MouseEvent) => {
      const link = target instanceof Element && target.closest("a");
      if (!link || !link.hash || link.pathname !== location.pathname) return;
      dataset.glide = "";
      clearTimeout(timer);
      timer = window.setTimeout(() => delete dataset.glide, 1000);
    };
    addEventListener("click", press, true);
    return () => {
      removeEventListener("click", press, true);
      clearTimeout(timer);
    };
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
