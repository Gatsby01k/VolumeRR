"use client";

import { useState } from "react";
import type { FlowId } from "@/contracts/content-model";
import { countries, products } from "@/lib/registry";
import type { MarketId } from "./gl/relief";
import { SelectionMark } from "./icons";
import { Portraits } from "./portraits";
import { useBrief } from "./providers";

type Journey = {
  name: string;
  /** Left and right ends of the rails, and the way value runs. */
  ends: [string, string];
  way: 1 | -1;
  question: string;
};
const journeys: Record<FlowId, Journey> = {
  pay_in: {
    name: "Deposit",
    ends: ["Player", "Operator"],
    way: 1,
    question:
      "Which reference connects a local deposit to the player’s account?",
  },
  payout: {
    name: "Withdrawal",
    ends: ["Player", "Operator"],
    way: -1,
    question:
      "Which recipient details and event confirm the player’s withdrawal?",
  },
  settlement: {
    name: "Settlement",
    ends: ["Processor", "Your bank"],
    way: 1,
    question:
      "Which balance, statement and local account should treasury reconcile?",
  },
};

/** Deposits run one way across the country, withdrawals run back. */
export function PlayerJourney({
  heading,
  summary,
}: {
  heading: string;
  summary: string;
}) {
  const [countryId, setCountryId] = useState(countries[0].id);
  const [flowId, setFlowId] = useState<FlowId>("pay_in");
  const { brief, addContext, announce } = useBrief();
  const country = countries.find((c) => c.id === countryId)!;
  const flow = products.find((p) => p.id === flowId)!;
  const journey = journeys[flowId];
  const [left, right] = journey.ends;
  const receiver = journey.way > 0 ? right : left;
  const added =
    brief.purpose === "merchant" &&
    brief.industryId === "igaming" &&
    brief.marketIds.includes(countryId) &&
    brief.flowIds.includes(flowId);
  return (
    <>
      <section className="plain-hero dark">
        <div className="wrap">
          <h1>{heading}</h1>
          <p className="lead">{summary}</p>
        </div>
      </section>
      <section className="journey paper">
        <h2 className="sr-only">Player payments by market</h2>
        <div className="wrap journey-controls">
          <fieldset>
            <legend className="sr-only">Player journey</legend>
            <div className="journey-choices">
              {products.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  aria-pressed={flowId === p.id}
                  onClick={() => setFlowId(p.id)}
                >
                  {journeys[p.id].name}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="sr-only">Market</legend>
            <div className="journey-choices">
              {countries.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  aria-pressed={countryId === c.id}
                  onClick={() => setCountryId(c.id)}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="journey-map">
          <Portraits
            markets={[countryId as MarketId]}
            className="journey-print"
            compose={(w, h) => ({
              area:
                w > h ? [w * 0.24, 0, w * 0.76, h] : [0, h * 0.1, w, h * 0.9],
              gap: w > h ? Math.max(6, h / 96) : 5,
              base: 0.12,
              way: journey.way,
            })}
          />
          <div className="wrap" aria-hidden="true">
            {[left, right].map((name) => (
              <strong key={name} data-receives={name === receiver}>
                {name}
              </strong>
            ))}
          </div>
        </div>
        <div className="wrap journey-foot">
          <p className="journey-question">
            <span className="muted">To confirm</span> {journey.question}
          </p>
          <button
            className={`button ${added ? "is-added" : ""}`}
            type="button"
            aria-disabled={added}
            onClick={() => {
              if (added) return;
              addContext({
                href: "/contact",
                label: journey.name,
                purpose: "merchant",
                industryId: "igaming",
                marketIds: [countryId],
                flowIds: [flowId],
              });
              announce(
                `${country.name} and ${flow.title.toLowerCase()} added to your iGaming brief.`,
              );
            }}
          >
            {added ? "In your brief" : "Add scenario to brief"}
            <SelectionMark selected={added} />
          </button>
        </div>
        <p className="sr-only" role="status">
          {country.name}, {country.currency}. {journey.name}: from{" "}
          {journey.way > 0 ? left : right} to {receiver}.
        </p>
      </section>
    </>
  );
}
