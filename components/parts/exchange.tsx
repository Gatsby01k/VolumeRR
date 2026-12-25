"use client";

import { useState } from "react";
import { exchange, situations, type Situation } from "@/lib/exchange";

/** Colours the words that decide what the other side may do. */
function Json({ text }: { text: string }) {
  return (
    <pre tabIndex={0}>
      <code>
        {text.split("\n").map((line, i) => {
          const pair = /^(\s*)"([^"]+)": (.*)$/.exec(line);
          if (!pair) return <span key={i}>{line + "\n"}</span>;
          const [, indent, name, value] = pair;
          const strong = ["status", "send_again", "release_goods"].includes(
            name,
          );
          return (
            <span key={i} data-strong={strong}>
              {indent}
              <b>&quot;{name}&quot;</b>: <em>{value}</em>
              {"\n"}
            </span>
          );
        })}
      </code>
    </pre>
  );
}

/** One call to the service, and what follows on five different days. */
export function Exchange() {
  const [at, setAt] = useState<Situation>("paid");
  const situation = situations.find((item) => item.id === at)!;
  return (
    <div className="exchange">
      <div className="exchange-choice">
        <div className="choice-chips" role="group" aria-label="What happens">
          {situations.map((item) => (
            <button
              key={item.id}
              className="chip"
              aria-pressed={item.id === at}
              onClick={() => setAt(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <p className="lead" aria-live="polite">
          {situation.story}
        </p>
      </div>
      <ol className="exchange-line" key={at}>
        {exchange[at].map((message, i) => (
          <li
            key={i}
            data-from={message.from}
            style={{ "--i": i } as React.CSSProperties}
          >
            <header>
              <span>{message.from === "you" ? "You" : "VolumeRail"}</span>
              <time className="num">{message.at}</time>
            </header>
            <h3>{message.title}</h3>
            <p>{message.note}</p>
            <Json text={message.body} />
          </li>
        ))}
      </ol>
      <p className="band-note">
        An example of the design. The names may change before the API is
        published.
      </p>
    </div>
  );
}
