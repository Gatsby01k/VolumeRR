"use client";

import { useState } from "react";
import {
  assess,
  licences,
  papers,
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

/** Three questions, one straight answer, before anybody writes an email. */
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
  const ready = trade && place && licence;
  const fit = ready ? assess(trade, country, licence) : null;
  const open = [trade, place, licence].filter((answer) => !answer).length;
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
        <div
          className="fit-answer"
          data-rail="fit-answer"
          data-verdict={fit?.verdict ?? "open"}
          aria-live="polite"
        >
          {fit ? (
            <div key={fit.title}>
              <h3>{fit.title}</h3>
              <p>{fit.text}</p>
              {fit.verdict !== "no" && (
                <>
                  <h4>Have this ready</h4>
                  <ul>
                    {papers.map((paper) => (
                      <li key={paper}>{paper}</li>
                    ))}
                  </ul>
                  <ContextLink
                    cta={{
                      label: "Discuss your flow",
                      href: "/contact",
                      marketIds: country ? [country.id] : [],
                    }}
                  />
                </>
              )}
            </div>
          ) : (
            <div className="fit-wait">
              <span aria-hidden="true">{open}</span>
              <p>
                {open === 3
                  ? "Answer three questions."
                  : preset && open === 2
                    ? "Answer two questions."
                    : open === 1
                      ? "One more."
                      : "Two more."}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
