"use client";

import { useState } from "react";
import {
  moneyText,
  newPayout,
  overpaid,
  readStatement,
  sendAgain,
  type Desk,
  type PayoutCase,
} from "@/lib/simulation";

const money = (minor: number) => moneyText("GHS", minor);
const times = (n: number) =>
  n === 1 ? "once" : n === 2 ? "twice" : `${n} times`;

function verdict(state: PayoutCase, desk: Desk, strict: boolean) {
  const { stage, amount } = state;
  if (strict) {
    if (stage === "resolved") return "Paid once. The statement closed it.";
    return desk.refusals
      ? "Refused. This payout is already with the processor, so we ask for its result."
      : `The result is unknown, so ${money(amount)} stays held.`;
  }
  const extra = overpaid(state, desk);
  if (stage === "resolved")
    return extra
      ? `Paid ${times(desk.sends)}. ${money(extra)} to get back from the recipient.`
      : "Paid once, by luck. Nothing would have stopped a second one.";
  return extra
    ? `Sent ${times(desk.sends)}. The first one may have arrived too.`
    : "The reply never came. Was it paid?";
}

function Lane({ state, strict }: { state: PayoutCase; strict: boolean }) {
  const desk = strict ? state.rail : state.retry;
  const amount = (state.amount / 100).toString();
  return (
    <article
      className="lane"
      data-strict={strict}
      data-open={state.stage === "resolved"}
      data-wrong={overpaid(state, desk) > 0}
    >
      <h3>{strict ? "VolumeRail" : "A simple retry"}</h3>
      <div className="lane-track" aria-hidden="true">
        {Array.from({ length: desk.sends }, (_, i) => (
          <i
            key={i}
            className="lane-load"
            style={{ "--n": i } as React.CSSProperties}
          >
            {amount}
          </i>
        ))}
        {strict && desk.refusals > 0 && (
          <i key={`stop-${desk.refusals}`} className="lane-load is-refused">
            {amount}
          </i>
        )}
        <span className="lane-hood">?</span>
        {strict && <b key={desk.refusals} data-hit={desk.refusals > 0} />}
      </div>
      <p className="lane-verdict" aria-live="polite">
        {verdict(state, desk, strict)}
      </p>
      <dl>
        <div>
          <dt>Left your account</dt>
          <dd className="num">{money(desk.left)}</dd>
        </div>
        <div>
          <dt>{strict ? "Still held" : "Meant to leave"}</dt>
          <dd className="num">{money(strict ? desk.held : state.amount)}</dd>
        </div>
      </dl>
    </article>
  );
}

/** One payout whose reply was lost, handled in two ways. */
export function LanesDemo() {
  const [state, setState] = useState(() => newPayout());
  const done = state.stage === "resolved";
  const spent = state.retry.sends >= 4;
  return (
    <>
      <div className="lanes" data-rail="lanes">
        <Lane state={state} strict={false} />
        <Lane state={state} strict />
      </div>
      <div className="silence-keys" data-rail="silence-keys">
        {done ? (
          <button className="button" onClick={() => setState(newPayout())}>
            Start over
          </button>
        ) : (
          <>
            <button
              className="button"
              disabled={spent}
              onClick={() => setState(sendAgain)}
            >
              Send it again
            </button>
            <button
              className="text-button"
              onClick={() => setState(readStatement)}
            >
              Read the processor’s statement
            </button>
          </>
        )}
        <p className="small muted">A simulation with invented amounts.</p>
      </div>
    </>
  );
}

export function Silence() {
  return (
    <section className="silence paper" data-rail="silence">
      <div className="wrap">
        <header className="home-head">
          <h2>
            <span data-rail="silence-title">No answer is not a no.</span>
          </h2>
          <p className="lead" data-rail="silence-lead">
            You send a payout and the reply gets lost on the way. The money may
            already be there. Send it again and see what each side does.
          </p>
        </header>
        <i className="silence-perch" data-perch="-0.5" aria-hidden="true" />
        <LanesDemo />
      </div>
    </section>
  );
}
