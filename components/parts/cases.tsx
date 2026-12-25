"use client";

import { useState } from "react";

export type Case = {
  id: string;
  title: string;
  story: string;
  see: string;
  we: string;
  you: string;
  never: string;
};

/** Troubles to choose from, each with what every side does about it. */
export function Cases({ cases }: { cases: Case[] }) {
  const [at, setAt] = useState(cases[0].id);
  const shown = cases.find((item) => item.id === at)!;
  return (
    <div className="cases">
      <ul className="cases-list">
        {cases.map((item) => (
          <li key={item.id}>
            <button
              aria-pressed={item.id === at}
              onClick={() => setAt(item.id)}
            >
              {item.title}
            </button>
          </li>
        ))}
      </ul>
      <div className="cases-sheet" aria-live="polite">
        <div key={shown.id}>
          <h3>{shown.title}</h3>
          <p className="lead">{shown.story}</p>
          <dl>
            <div>
              <dt>You see</dt>
              <dd>{shown.see}</dd>
            </div>
            <div>
              <dt>We do</dt>
              <dd>{shown.we}</dd>
            </div>
            <div>
              <dt>You do</dt>
              <dd>{shown.you}</dd>
            </div>
            <div data-never="">
              <dt>Nobody should</dt>
              <dd>{shown.never}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
