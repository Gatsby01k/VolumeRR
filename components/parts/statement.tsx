"use client";

import { useState } from "react";
import { settled, statementLines, stillOpen } from "@/lib/desk";
import { amountText } from "@/lib/simulation";

const SHORT = 30_000_00;

/** A settlement read line by line, down to what the bank received. */
export function Statement() {
  const [at, setAt] = useState("charges");
  const [received, setReceived] = useState(settled);
  const line = statementLines.find((item) => item.id === at)!;
  const open = stillOpen(received);
  return (
    <div className="statement">
      <div className="statement-sheet">
        <header>
          <h3>Settlement 0017</h3>
          <span>GHS</span>
        </header>
        <ul>
          {statementLines.map((item) => (
            <li key={item.id}>
              <button
                aria-pressed={at === item.id}
                onClick={() => setAt(item.id)}
              >
                <span>{item.label}</span>
                <span className="num">{amountText(item.amount, true)}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="statement-total">
          <span>Sent to your bank</span>
          <span className="num">{amountText(settled)}</span>
        </p>
        <p className="statement-bank" data-open={open > 0}>
          <span>Received at your bank</span>
          <span className="num">{amountText(received)}</span>
        </p>
      </div>
      <div className="statement-side">
        <div aria-live="polite">
          <h3 key={line.id}>{line.label}</h3>
          <p className="lead">{line.text}</p>
        </div>
        <fieldset className="switch-row">
          <legend>What did the bank show?</legend>
          <div className="switch">
            <button
              aria-pressed={received === settled}
              onClick={() => setReceived(settled)}
            >
              The full amount
            </button>
            <button
              aria-pressed={received === SHORT}
              onClick={() => setReceived(SHORT)}
            >
              Less than was sent
            </button>
          </div>
        </fieldset>
        <p className="statement-verdict" aria-live="polite">
          {open
            ? `GHS ${amountText(open)} has not arrived. The settlement stays open for that amount until your bank’s statement shows it.`
            : "Both records agree, so the settlement can be closed."}
        </p>
      </div>
    </div>
  );
}
