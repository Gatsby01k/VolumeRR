"use client";

import { amountText, type PayState } from "@/lib/simulation";
import { Sheet } from "../parts/sheet";
import { useVisit } from "./visit";

const words: Record<PayState, string> = {
  ready: "received",
  asked: "with_processor",
  approving: "with_processor",
  confirmed: "paid",
  settled: "settled",
  declined: "declined",
  unknown: "unknown",
  closed_unpaid: "closed_unpaid",
};

/** What a store's own system is told about the payment of this visit. */
export function OwnMessage() {
  const { payment, state } = useVisit();
  const paid = state === "confirmed" || state === "settled";
  return (
    <Sheet
      body={{
        reference: payment.reference,
        amount: amountText(payment.amount),
        currency: payment.currency,
        status: words[state],
        release_goods: paid,
      }}
    />
  );
}
