"use client";

import type { ReactNode } from "react";
import { amountText, type PayState } from "@/lib/simulation";
import { RailStage } from "../world/stage";
import type { Signal } from "../world/world";
import { useCinema } from "./cinema";
import { homeRoute } from "./route";
import { useVisit } from "./visit";

const signals: Record<PayState, Signal> = {
  ready: "waiting",
  asked: "waiting",
  approving: "approving",
  confirmed: "paid",
  settled: "paid",
  declined: "declined",
  unknown: "unknown",
  closed_unpaid: "closed",
};

/** The rail of the home page carries the payment of this visit. */
export function Stage({ children }: { children: ReactNode }) {
  const { payment, state, phone } = useVisit();
  const { watching } = useCinema();
  return (
    <RailStage
      route={homeRoute}
      label={{
        amount: amountText(payment.amount).replace(/\.00$/, ""),
        currency: payment.currency,
      }}
      signal={
        state === "approving" && phone === "approved"
          ? "approved"
          : signals[state]
      }
      resting={watching}
    >
      {children}
    </RailStage>
  );
}
