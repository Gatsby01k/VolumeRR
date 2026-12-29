"use client";

import { useEffect, useRef, useState } from "react";
import { moneyText, type PayState } from "@/lib/simulation";
import { ContextLink } from "../providers";
import { useVisit } from "./visit";

const endings: Record<PayState, { title: string; result: string }> = {
  ready: { title: "Your payment is still waiting.", result: "No answer given" },
  asked: { title: "Your payment is still waiting.", result: "No answer given" },
  approving: { title: "Your payment is on its way.", result: "Being checked" },
  confirmed: { title: "Your payment made it.", result: "Paid" },
  settled: { title: "Your payment made it.", result: "Paid and settled" },
  declined: { title: "You declined. Nothing moved.", result: "Declined" },
  unknown: { title: "Your payment is still unknown.", result: "Unknown, held" },
  closed_unpaid: {
    title: "Your payment closed unpaid.",
    result: "Closed, not paid",
  },
};

/** Prints the slip when it comes into view, and again after a new answer. */
function usePrinter(state: PayState) {
  const printer = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [printed, setPrinted] = useState<PayState | null>(null);
  useEffect(() => {
    setReady(true);
    const watcher = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setPrinted(state),
      { threshold: 0.4 },
    );
    watcher.observe(printer.current!);
    return () => watcher.disconnect();
  }, [state]);
  return {
    ref: printer,
    // Without scripting the slip is simply there.
    "data-print": ready ? (printed === state ? "run" : "wait") : undefined,
  };
}

/** The end of the rail: what became of the payment, and the next step. */
export function Arrival() {
  const { payment, state, steps } = useVisit();
  const printer = usePrinter(state);
  const { title, result } = endings[state];
  const waiting = state === "asked" || state === "ready";
  const records = steps.filter((step) => step.event).length;
  return (
    <section className="arrival dark" data-rail="arrival">
      <div className="wrap arrival-grid">
        <div>
          <h2>{title}</h2>
          <p className="lead">
            {waiting
              ? "It has followed you all the way down. Go back and answer it, or bring us a real one."
              : "That was a simulation. Tell us where the real ones should go, and we will say what is possible."}
          </p>
          <div className="arrival-actions" data-rail="arrival-actions">
            <ContextLink
              cta={{ label: "Discuss your flow", href: "/contact" }}
            />
            {waiting && (
              <a className="link-line" href="#inside">
                Answer the payment
              </a>
            )}
          </div>
        </div>
        <i className="arrival-perch" data-perch="0.5" aria-hidden="true" />
        <div className="printer" data-rail="receipt" {...printer}>
          <div className="printer-mouth">
            <dl className="receipt" key={state}>
              <div className="receipt-sum">
                <dt>Simulation</dt>
                <dd className="num">
                  {moneyText(payment.currency, payment.amount)}
                </dd>
              </div>
              <div>
                <dt>Reference</dt>
                <dd>{payment.reference}</dd>
              </div>
              <div>
                <dt>Result</dt>
                <dd>{result}</dd>
              </div>
              <div>
                <dt>Times sent</dt>
                <dd className="num">1</dd>
              </div>
              <div>
                <dt>Records kept</dt>
                <dd className="num">{records}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
