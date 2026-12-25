"use client";

import { useState } from "react";
import { deskEntries, deskPosition, deskStates, deskTotal } from "@/lib/desk";
import { amountText } from "@/lib/simulation";

const views = [
  { id: "all", label: "Everything", keep: () => true },
  {
    id: "you",
    label: "Needs you",
    keep: (entry: (typeof deskEntries)[number]) => entry.needsYou,
  },
  {
    id: "unknown",
    label: "Unknown",
    keep: (entry: (typeof deskEntries)[number]) => entry.state === "unknown",
  },
];

/** The merchant's screen: where the money stands and what needs a person. */
export function Desk() {
  const [view, setView] = useState("all");
  const [open, setOpen] = useState("payout_0093");
  const keep = views.find((item) => item.id === view)!.keep;
  return (
    <div className="desk">
      <section className="desk-position" aria-labelledby="desk-position">
        <h3 id="desk-position">With your processor in Ghana</h3>
        <p className="desk-total num">
          <small>GHS</small> {amountText(deskTotal)}
        </p>
        <div className="desk-bar" aria-hidden="true">
          {deskPosition.map((part) => (
            <i
              key={part.id}
              data-part={part.id}
              style={{ flexGrow: part.amount }}
            />
          ))}
        </div>
        <dl>
          {deskPosition.map((part) => (
            <div key={part.id} data-part={part.id}>
              <dt>{part.label}</dt>
              <dd className="num">{amountText(part.amount)}</dd>
              <dd className="small muted">{part.note}</dd>
            </div>
          ))}
        </dl>
        <p className="desk-holder">
          <strong>The processor holds it. The claim is yours.</strong>
          <span className="small muted">
            VolumeRail passes on your instructions and never holds a balance.
          </span>
        </p>
      </section>
      <section className="desk-list" aria-labelledby="desk-list">
        <header>
          <h3 id="desk-list">This morning</h3>
          <div className="switch" role="group" aria-label="Show">
            {views.map((item) => (
              <button
                key={item.id}
                aria-pressed={view === item.id}
                onClick={() => setView(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </header>
        <ul>
          {deskEntries.filter(keep).map((entry) => {
            const state = deskStates[entry.state];
            const shown = open === entry.id;
            return (
              <li key={entry.id} data-open={shown}>
                <button
                  aria-expanded={shown}
                  onClick={() => setOpen(shown ? "" : entry.id)}
                >
                  <span className="desk-id">
                    {entry.id}
                    <small>
                      {entry.kind}, {entry.time}
                    </small>
                  </span>
                  <span className="status" data-lamp={state.lamp}>
                    {state.label}
                  </span>
                  <span className="desk-sum num">
                    {amountText(entry.amount)}
                  </span>
                </button>
                {shown && (
                  <div className="desk-more">
                    <p>{entry.next}</p>
                    <ol>
                      {entry.log.map((line) => (
                        <li key={line.at + line.text}>
                          <span className="num">{line.at}</span> {line.text}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
