"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { useBrief } from "./providers";
import { sampleManta } from "@/lib/manta/motion";
import { paperSurface, paperContact } from "@/lib/manta/paper";
import silhouette from "@/lib/manta/silhouette.json";

export function MantaScene({ children }: { children: ReactNode }) {
  const {
    revealPhase,
    revealStartedAt,
    companionState,
    endReveal,
    reducedMotion,
    mantaVisible,
    showcase,
  } = useBrief();
  const scene = useRef<HTMLElement>(null);
  const mobilePaper = useRef<SVGSVGElement>(null);
  const drawMobile = (lift: number) => {
    const node = scene.current,
      svg = mobilePaper.current;
    const actor = node?.querySelector<HTMLElement>(".hero-manta");
    if (!node || !svg || !actor || innerWidth >= 600) return;
    const parent = node.getBoundingClientRect(),
      b = actor.getBoundingClientRect();
    const x = b.left - parent.left + b.width * 0.947,
      w = parent.width,
      y = 32 - (lift * b.width) / 280;
    const line = `M0 32H${x - 26}Q${x - 12} 32 ${x} ${y}Q${x + 12} 32 ${Math.min(w, x + 26)} 32H${w}`;
    svg.querySelector(".mobile-paper-fill")?.setAttribute("d", `${line}V44H0Z`);
    svg.querySelector(".mobile-paper-edge")?.setAttribute("d", line);
  };
  const revealing = revealPhase !== "ready";
  useLayoutEffect(() => {
    const node = scene.current;
    if (!node) return;
    const anchor = () => {
      const actor = node.querySelector<HTMLElement>(".hero-manta");
      const svg = node.querySelector<SVGSVGElement>(".signature");
      const wrap = node.querySelector<HTMLElement>(".home-hero-inner");
      if (!actor) {
        mobilePaper.current
          ?.querySelectorAll("path")
          .forEach((path) => path.removeAttribute("d"));
        return;
      }
      if (!svg || !wrap) return;
      if (innerWidth < 1280) actor.style.removeProperty("width");
      const width = actor.getBoundingClientRect().width;
      const bounds = wrap.getBoundingClientRect();
      if (innerWidth < 600) {
        actor.dataset.mantaMode = "mobile";
        actor.style.removeProperty("left");
        const title = node
          .querySelector<HTMLElement>(".hero-markets")
          ?.getBoundingClientRect();
        if (title) {
          const fold = title.top - 14;
          actor.style.top = `${fold - bounds.top - width * 0.599}px`;
          if (mobilePaper.current)
            mobilePaper.current.style.top = `${fold - node.getBoundingClientRect().top - 32}px`;
        }
        drawMobile(0);
        actor.dataset.mantaPositioned = "true";
        return;
      }
      if (innerWidth < 1280) {
        actor.dataset.mantaMode = "compact";
        const heading = node.querySelector(".home-market-focus>.eyebrow");
        if (heading) {
          const range = document.createRange();
          range.selectNodeContents(heading);
          const label = range.getBoundingClientRect();
          const left = Math.min(label.right + 12, bounds.right - width - 8);
          actor.style.left = `${left - bounds.left}px`;
          actor.style.top = `${label.top - bounds.top - width * (left < label.right + 12 ? 0.9 : 0.35)}px`;
        }
        actor.dataset.mantaPositioned = "true";
        return;
      }
      const matrix = svg.getScreenCTM();
      if (!matrix) return;
      const mask = Uint8Array.from(atob(silhouette.mask), (c) =>
        c.charCodeAt(0),
      );
      const occupied: Array<[number, number]> = [];
      for (let i = 0; i < silhouette.grid ** 2; i++)
        if (mask[i >> 3] & (1 << (i & 7)))
          occupied.push([i % silhouette.grid, Math.floor(i / silhouette.grid)]);
      const protectedRects = Array.from(
        node.querySelectorAll(
          ".hero-button,.home-intro .lead,.home-hero h1>span,.home-market-focus>a",
        ),
      ).flatMap((element) => {
        if (element.matches(".lead,h1>span")) {
          const r = document.createRange();
          r.selectNodeContents(element);
          return Array.from(r.getClientRects()).filter(
            (b) => b.width > 1 && b.height > 1,
          );
        }
        return [element.getBoundingClientRect()];
      });
      const bottom = Math.min(innerHeight, node.getBoundingClientRect().bottom);
      let best:
        | { left: number; top: number; width: number; y: number; score: number }
        | undefined;
      for (const size of [280, 252, 220])
        for (let y = 280; y <= 420; y += 10) {
          const point = svg.createSVGPoint();
          point.x = 14 + (214 * (y - 260)) / 360;
          point.y = y;
          const contact = point.matrixTransform(matrix),
            left = contact.x - size * 0.89,
            top = contact.y - size * 0.25,
            cell = size / silhouette.grid;
          const intersects = occupied.some(([x, y]) =>
            protectedRects.some(
              (r) =>
                left + (x + 1) * cell > r.left - 4 &&
                left + x * cell < r.right + 4 &&
                top + (y + 1) * cell > r.top - 4 &&
                top + y * cell < r.bottom + 4,
            ),
          );
          if (intersects) continue;
          const visible =
            occupied.filter(
              ([x, y]) =>
                left + x * cell >= 0 &&
                left + (x + 1) * cell <= innerWidth &&
                top + y * cell >= 0 &&
                top + (y + 1) * cell <= bottom,
            ).length / occupied.length;
          const score = visible * 100 + (size - 220) * 0.04 - (y - 280) * 0.001;
          if (!best || score > best.score)
            best = { left, top, width: size, y, score };
        }
      if (best) {
        actor.dataset.mantaMode = "showcase";
        actor.style.width = `${best.width}px`;
        actor.style.left = `${best.left - bounds.left}px`;
        actor.style.top = `${best.top - bounds.top}px`;
        node.dataset.mantaContactY = String(best.y);
        actor.dataset.mantaPositioned = "true";
      }
    };
    anchor();
    const observer = new ResizeObserver(anchor);
    observer.observe(node);
    let live = true;
    void document.fonts.ready.then(() => {
      if (live) anchor();
    });
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [mantaVisible]);
  useEffect(() => {
    const node = scene.current;
    if (!node || !revealing || reducedMotion || !showcase) return;
    const paper = paperSurface(node);
    let frame = 0;
    const tick = (now: number) => {
      const elapsed = now - revealStartedAt;
      const lift = sampleManta("reveal", elapsed).lift;
      paper?.draw(lift);
      drawMobile(lift);
      if (elapsed < 800) frame = requestAnimationFrame(tick);
    };
    tick(performance.now());
    return () => {
      cancelAnimationFrame(frame);
      paper?.reset();
      drawMobile(0);
    };
  }, [revealing, revealStartedAt, reducedMotion, showcase]);
  return (
    <section
      ref={scene}
      className="home-hero dark"
      data-manta-reveal={reducedMotion ? "ready" : revealPhase}
      data-manta-reaction={companionState}
      onPointerDownCapture={() => endReveal(true)}
      onKeyDownCapture={() => endReveal(true)}
      onFocusCapture={() => endReveal(true)}
    >
      {children}
      <svg ref={mobilePaper} className="manta-mobile-paper" aria-hidden="true">
        <path className="mobile-paper-fill" />
        <path className="mobile-paper-edge" />
      </svg>
    </section>
  );
}

export function MantaExploreLink({
  href,
  countryId,
  children,
}: {
  href: string;
  countryId?: string;
  children: ReactNode;
}) {
  const { signalCompanion } = useBrief();
  const explore = () => signalCompanion({ type: "market_selected", countryId });
  return (
    <Link
      href={href}
      data-manta-target={countryId}
      onPointerEnter={explore}
      onFocus={explore}
    >
      {children}
    </Link>
  );
}
