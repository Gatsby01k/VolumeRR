"use client";

import { PrintMark } from "./icons";

export function PrintBrief() {
  return (
    <button className="button" type="button" onClick={() => window.print()}>
      Print / save PDF <PrintMark />
    </button>
  );
}
