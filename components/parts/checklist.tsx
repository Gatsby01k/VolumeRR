"use client";

import { useState } from "react";
import { checklist, checklistSize } from "@/lib/checklist";
import { PrintMark } from "../icons";

/** A list to tick off and print. It is not saved and not sent. */
export function Checklist() {
  const [done, setDone] = useState<string[]>([]);
  const left = checklistSize - done.length;
  return (
    <div className="checklist">
      <div className="checklist-side">
        <p className="checklist-count" aria-live="polite">
          <span className="num">{done.length}</span>
          <small>of {checklistSize} ready</small>
        </p>
        <div className="checklist-rail" aria-hidden="true">
          <i
            style={
              { "--done": done.length / checklistSize } as React.CSSProperties
            }
          />
        </div>
        <p>
          {left === 0
            ? "You are ready for the first conversation."
            : done.length === 0
              ? "Tick what you already have. Your ticks stay on this page only."
              : left === 1
                ? "One thing left."
                : `${left} things left.`}
        </p>
        <button className="button" type="button" onClick={() => window.print()}>
          Print the list <PrintMark />
        </button>
      </div>
      <div>
        {checklist.map((group) => (
          <fieldset key={group.title}>
            <legend>{group.title}</legend>
            {group.items.map((item) => (
              <label className="checkline" key={item}>
                <input
                  type="checkbox"
                  checked={done.includes(item)}
                  onChange={(event) =>
                    setDone(
                      event.target.checked
                        ? [...done, item]
                        : done.filter((other) => other !== item),
                    )
                  }
                />
                {item}
              </label>
            ))}
          </fieldset>
        ))}
      </div>
    </div>
  );
}
