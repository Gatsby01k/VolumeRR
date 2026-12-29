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

/**
 * Troubles to choose from, each with what every side does about it. All of them
 * are in the page from the start: search engines read them, and without
 * JavaScript they stand one under another.
 */
export function Cases({ cases }: { cases: Case[] }) {
  const [at, setAt] = useState(cases[0].id);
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
        {cases.map((item) => (
          <div key={item.id} hidden={item.id !== at}>
            <h3>{item.title}</h3>
            <p className="lead">{item.story}</p>
            <dl>
              <div>
                <dt>You see</dt>
                <dd>{item.see}</dd>
              </div>
              <div>
                <dt>We do</dt>
                <dd>{item.we}</dd>
              </div>
              <div>
                <dt>You do</dt>
                <dd>{item.you}</dd>
              </div>
              <div data-never="">
                <dt>Nobody should</dt>
                <dd>{item.never}</dd>
              </div>
            </dl>
          </div>
        ))}
      </div>
    </div>
  );
}
