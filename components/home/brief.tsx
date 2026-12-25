"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { briefSheetHref } from "@/lib/domain/brief-sheet";
import { BriefChoices } from "../brief-builder";
import { EngravedNote } from "../engraved-note";
import { Manta, useBrief } from "../providers";

export function Brief() {
  const { brief, reducedMotion, setShowcase } = useBrief();
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    // The floating brief steps aside while the printed one is on screen.
    const observer = new IntersectionObserver(
      ([entry]) => setShowcase(entry.isIntersecting),
      { rootMargin: "-35% 0px -35% 0px" },
    );
    observer.observe(root.current!);
    return () => {
      observer.disconnect();
      setShowcase(false);
    };
  }, [setShowcase]);
  const chosen = brief.marketIds.length + brief.flowIds.length > 0;
  return (
    <section ref={root} className="home-brief section dark">
      <div className="wrap home-brief-layout">
        <div>
          <h2>Put your flow on paper.</h2>
          <p className="lead muted">
            Choose where you want to operate and how value needs to move. The
            same brief follows you into the first conversation.
          </p>
          <BriefChoices />
          <div className="home-brief-actions">
            <Link className="button" href="/contact">
              Review brief
            </Link>
            {chosen && (
              <Link className="link-line" href={briefSheetHref(brief)}>
                Open brief sheet
              </Link>
            )}
          </div>
        </div>
        <EngravedNote scope={brief} still={reducedMotion}>
          <Manta className="note-manta" slot="market" lazy />
        </EngravedNote>
      </div>
    </section>
  );
}
