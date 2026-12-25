"use client";

import Link from "next/link";
import { useRef } from "react";

/** The metal wordmark, wall to wall. Light follows the pointer across it. */
export function WideWordmark() {
  const root = useRef<HTMLAnchorElement>(null);
  return (
    <Link
      ref={root}
      href="/"
      className="wide-wordmark"
      aria-label="VolumeRail home"
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        root.current?.style.setProperty(
          "--glint",
          `${(((event.clientX - box.left) / box.width) * 100).toFixed(1)}%`,
        );
      }}
    >
      <img
        src="/brand/wordmark-wide.webp"
        width="1720"
        height="275"
        alt=""
        loading="lazy"
        decoding="async"
      />
      <i aria-hidden="true" />
    </Link>
  );
}
