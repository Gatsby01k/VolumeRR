"use client";

import { useState } from "react";
import {
  assess,
  gates,
  licences,
  papersInShort,
  trades,
  type Licence,
  type Trade,
} from "@/lib/domain/fit";
import { countries } from "@/lib/registry";
import { ContextLink } from "../providers";

function Question<T extends string>({
  title,
  options,
  value,
  onChoose,
}: {
  title: string;
  options: { id: T; label: string }[];
  value: T | null;
  onChoose: (value: T) => void;
}) {
  return (
    <fieldset className="fit-question">
      <legend>{title}</legend>
      <div className="choice-chips">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className="chip"
            aria-pressed={value === option.id}
            onClick={() => onChoose(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Three questions, one straight answer, before anybody writes an email.
    Every answer opens a gate on a rail, and the rail shows which one holds. */
export function Fit({
  preset = null,
  title = "Can we work together?",
}: {
  preset?: Trade | null;
  title?: string;
}) {
  const [trade, setTrade] = useState<Trade | null>(preset);
  const [place, setPlace] = useState<string | null>(null);
  const [licence, setLicence] = useState<Licence | null>(null);
  const country = countries.find((item) => item.id === place) ?? null;
  const answers = [trade, place, licence];
  const fit =
    trade && place && licence ? assess(trade, country, licence) : null;
  // How many gates the business has passed.
  const at = fit
    ? { country: 1, licence: 2, none: 3 }[fit.held ?? "none"]
    : answers.findIndex((answer) => !answer);
  const words = fit ?? gates[at];
  return (
    <section className="fit paper" id="fit" data-rail="fit">
      <div className="wrap fit-grid">
        <div>
          <h2>{title}</h2>
          <p className="lead">
            {preset ? "Two" : "Three"} questions. The answer may be no, and you
            will know it now rather than after a month of emails.
          </p>
          {!preset && (
            <Question
              title="What do you sell?"
              options={trades}
              value={trade}
              onChoose={setTrade}
            />
          )}
          <Question
            title="Where are your customers?"
            options={[
              ...countries.map((item) => ({
                id: item.id as string,
                label: item.name,
              })),
              { id: "elsewhere", label: "Another country" },
            ]}
            value={place}
            onChoose={setPlace}
          />
          <Question
            title="Do you hold a licence for it?"
            options={licences}
            value={licence}
            onChoose={setLicence}
          />
        </div>
        <div className="fit-side" data-rail="fit-side">
          <div
            className="fit-answer"
            data-verdict={fit?.verdict ?? "open"}
            aria-live="polite"
          >
            <div
              className="gates"
              style={{ "--at": at } as React.CSSProperties}
              aria-hidden="true"
            >
              {gates.map((gate, i) => (
                <i
                  key={gate.name}
                  style={{ "--n": i } as React.CSSProperties}
                  data-gate={
                    fit && i === at
                      ? fit.verdict === "no"
                        ? "refused"
                        : "held"
                      : answers[i]
                        ? "open"
                        : "shut"
                  }
                >
                  <span>{gate.name}</span>
                </i>
              ))}
              <b>You</b>
            </div>
            <div className="fit-words" key={words.title}>
              <h3>{words.title}</h3>
              <p>{words.text}</p>
              {fit && fit.verdict !== "no" && (
                <>
                  <ContextLink
                    cta={{
                      label: "Discuss your flow",
                      href: "/contact",
                      marketIds: country ? [country.id] : [],
                    }}
                  />
                  <h4>Have this ready</h4>
                  <ul>
                    {papersInShort.map((paper) => (
                      <li key={paper}>{paper}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
          {/* She waits below the card as long as it leaves her the room. */}
          <i
            className="fit-perch"
            data-perch="-0.35"
            hidden={!!fit}
            aria-hidden="true"
          />
        </div>
      </div>
    </section>
  );
}
