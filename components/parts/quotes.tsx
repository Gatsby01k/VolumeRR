"use client";

import { useId, useState } from "react";
import { breakEven, monthlyCost, type Month, type Quote } from "@/lib/quote";
import { amountText } from "@/lib/simulation";

type Texts<T> = Record<keyof T, string>;

const monthFields: { id: keyof Month; label: string }[] = [
  { id: "payments", label: "Payments a month" },
  { id: "average", label: "Average payment" },
  { id: "payouts", label: "Payouts a month" },
  { id: "transfers", label: "Transfers to your bank" },
];
const quoteFields: { id: keyof Quote; label: string }[] = [
  { id: "percent", label: "Percent of each payment" },
  { id: "fixed", label: "Plus, on each payment" },
  { id: "payout", label: "For each payout" },
  { id: "transfer", label: "For each transfer to the bank" },
  { id: "minimum", label: "Monthly minimum" },
];
const numbers = <T extends object>(texts: Texts<T>) =>
  Object.fromEntries(
    Object.entries(texts as Record<string, string>).map(([key, text]) => [
      key,
      parseFloat(text.replace(",", ".")),
    ]),
  ) as unknown as T;
const money = (value: number) => amountText(Math.round(value * 100));

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="quote-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={(event) =>
          onChange(event.target.value.replace(/[^\d.,]/g, "").slice(0, 12))
        }
      />
    </div>
  );
}

/** Two quotes on the visitor's own month. Nothing leaves the browser. */
export function Quotes() {
  const [month, setMonth] = useState<Texts<Month>>({
    payments: "2000",
    average: "45",
    payouts: "300",
    transfers: "8",
  });
  const [quotes, setQuotes] = useState<Texts<Quote>[]>([
    { percent: "3.5", fixed: "0", payout: "0", transfer: "0", minimum: "0" },
    {
      percent: "1.9",
      fixed: "0.4",
      payout: "1.5",
      transfer: "15",
      minimum: "500",
    },
  ]);
  const usual = numbers<Month>(month);
  const [a, b] = quotes.map((quote) => numbers<Quote>(quote));
  const costs = [monthlyCost(a, usual), monthlyCost(b, usual)];
  const top = Math.max(costs[0].total, costs[1].total) || 1;
  const gap = Math.abs(costs[0].total - costs[1].total);
  const cheaper = costs[0].total < costs[1].total ? "A" : "B";
  const turn = breakEven(a, b, usual);
  return (
    <div className="quotes">
      <fieldset className="quotes-month">
        <legend>Your month</legend>
        {monthFields.map((field) => (
          <Field
            key={field.id}
            label={field.label}
            value={month[field.id]}
            onChange={(value) => setMonth({ ...month, [field.id]: value })}
          />
        ))}
      </fieldset>
      {quotes.map((quote, i) => (
        <fieldset
          key={i}
          className="quotes-slab"
          data-cheaper={gap > 0 && "AB"[i] === cheaper}
        >
          <legend>Quote {"AB"[i]}</legend>
          {quoteFields.map((field) => (
            <Field
              key={field.id}
              label={field.label}
              value={quote[field.id]}
              onChange={(value) =>
                setQuotes(
                  quotes.map((item, at) =>
                    at === i ? { ...item, [field.id]: value } : item,
                  ),
                )
              }
            />
          ))}
          <p className="quotes-total">
            <span className="num">{money(costs[i].total)}</span>
            <small>
              a month, {costs[i].share.toFixed(2)}% of what you take
              {costs[i].unused > 0 &&
                `, of which ${money(costs[i].unused)} only to reach the minimum`}
            </small>
          </p>
          <div className="quotes-rail" aria-hidden="true">
            <i style={{ width: `${(costs[i].total / top) * 100}%` }} />
          </div>
        </fieldset>
      ))}
      <p className="quotes-verdict" aria-live="polite">
        {gap < 0.005
          ? "Both cost the same."
          : `Quote ${cheaper} costs ${money(gap)} less a month.`}{" "}
        {turn && (
          <span>
            They would cost the same at an average payment of {money(turn)}
            {costs.some((cost) => cost.unused > 0) && ", without the minimum"}.
          </span>
        )}
      </p>
      <p className="band-note">
        The figures are examples, so replace them with your own. Any currency
        works, and nothing you type leaves your browser. These are not our
        prices.
      </p>
    </div>
  );
}
