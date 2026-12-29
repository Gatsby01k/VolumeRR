"use client";

import {
  amountText,
  moneyText,
  tills,
  type Choice,
  type PayState,
  type SimMarket,
} from "@/lib/simulation";
import { useVisit } from "./visit";

const answers: { id: Choice; label: string }[] = [
  { id: "approve", label: "Approves" },
  { id: "decline", label: "Declines" },
  { id: "silence", label: "Doesn’t answer" },
];
const words: Record<PayState, string> = {
  ready: "Not sent",
  asked: "Asked, not paid",
  approving: "Asked, not paid",
  confirmed: "Paid",
  settled: "Paid and settled",
  declined: "Declined",
  unknown: "Unknown",
  closed_unpaid: "Closed, not paid",
};

/** The same payment as the merchant sees it: signals, then the statement. */
export function Inside() {
  const { market, setMarket, payment, choice, choose, steps, state } =
    useVisit();
  const events = steps.filter((step) => step.event);
  const lines = steps.filter((step) => step.line);
  const position = lines.length
    ? lines[lines.length - 1].line!.position
    : payment.opening;
  return (
    <section
      className="inside dark"
      id="inside"
      data-rail="inside"
      tabIndex={-1}
    >
      <div className="wrap inside-grid">
        <div className="inside-lead">
          <h2>
            <span data-rail="inside-title">One payment, both sides.</span>
          </h2>
          <p className="lead" data-rail="inside-lead">
            Your customer sees a request. You see what is known about it, and
            nothing says “paid” before the processor confirms it.
          </p>
          <fieldset className="switch-row">
            <legend>The customer</legend>
            <div
              className="switch"
              data-at={answers.findIndex((a) => a.id === choice)}
            >
              {answers.map((answer) => (
                <button
                  key={answer.id}
                  aria-pressed={choice === answer.id}
                  onClick={() => choose(answer.id)}
                >
                  {answer.label}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="switch-row">
            <legend>The market</legend>
            <div
              className="switch"
              data-at={Object.keys(tills).indexOf(market)}
            >
              {(Object.keys(tills) as SimMarket[]).map((id) => (
                <button
                  key={id}
                  aria-pressed={market === id}
                  onClick={() => setMarket(id)}
                >
                  {tills[id].country}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <div
          className="stand inside-stand"
          data-stand="0.55"
          data-rail="inside-phone"
          aria-hidden="true"
        />
        <div className="inside-panels" data-rail="panels">
          <section className="panel" aria-labelledby="system-title">
            <header>
              <h3 id="system-title">Your system</h3>
              <span className="lamp" data-state={state}>
                {words[state]}
              </span>
            </header>
            <ol className="events" aria-live="polite">
              {events.map((step, i) => (
                <li key={`${choice}-${step.event!.name}-${i}`}>
                  <b>{step.event!.name}</b>
                  <span>{step.event!.text}</span>
                </li>
              ))}
            </ol>
          </section>
          <section className="record" aria-labelledby="slip-title">
            <header>
              <h3 id="slip-title">Statement at the processor</h3>
              <span className="num">{payment.currency}</span>
            </header>
            <dl>
              <div>
                <dt>Before</dt>
                <dd className="num">{amountText(payment.opening)}</dd>
              </div>
              {lines.map((step, i) => (
                <div key={`${choice}-${i}`} className="is-new">
                  <dt>{step.line!.text}</dt>
                  <dd className="num">
                    {step.line!.amount
                      ? amountText(step.line!.amount, true)
                      : "0.00"}
                  </dd>
                </div>
              ))}
              {/* The form has room for two entries, so nothing moves later. */}
              {Array.from({ length: Math.max(0, 2 - lines.length) }, (_, i) => (
                <div key={`blank-${i}`} className="is-blank" aria-hidden="true">
                  <dt />
                  <dd />
                </div>
              ))}
              <div className="record-total">
                <dt>Now</dt>
                <dd className="num" key={position}>
                  {moneyText(payment.currency, position)}
                </dd>
              </div>
            </dl>
          </section>
          <p className="small muted">
            A simulation with invented amounts. Real answers take longer than
            this, and no route is live yet.
          </p>
        </div>
      </div>
    </section>
  );
}
