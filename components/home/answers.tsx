import Link from "next/link";
import { SelectionMark } from "../icons";

const answers = [
  {
    question: "Can I use it today?",
    answer:
      "No. No route is live yet. Ghana is the first corridor, and it opens only after the processor contract, the permissions and the first merchant’s eligibility are confirmed.",
  },
  {
    question: "Do you ever hold our money?",
    answer:
      "No. A licensed local processor executes the payments and holds the funds. You keep a direct claim on them there, and settlement goes from the processor to your verified bank account.",
  },
  {
    question: "What will it cost?",
    answer:
      "There is no price list, because there is no live route to price. When there is one, a quote will name the processor’s charge and our service fee as separate lines. Ours is invoiced and never taken out of your settlement.",
  },
  {
    question: "What happens to a payment that gets stuck?",
    answer:
      "It is shown as unknown, not as failed. The money stays reserved, nothing is sent again, and the processor’s own record decides how it ends.",
    href: "/developers/payment-lifecycle",
    label: "Read the payment lifecycle",
  },
  {
    question: "How are payouts funded?",
    answer:
      "From your own money, already confirmed at the processor, before anything is sent. We do not lend and do not pay out against money that is still expected.",
  },
  {
    question: "Do you work with betting companies?",
    answer:
      "Yes, with those licensed in the country where their customers are. An offshore licence alone is not enough.",
    href: "/industries/igaming",
    label: "See what we ask from betting companies",
  },
  {
    question: "Which currencies?",
    answer:
      "The local one of each market. At launch there is no currency conversion, no cards, no cash and no stablecoins.",
  },
  {
    question: "Can finance match everything?",
    answer:
      "That is what the service is for. Every payment keeps your reference from the instruction to the statement, and differences are shown rather than hidden.",
    href: "/developers/reconciliation",
    label: "See how records are matched",
  },
];

export function Answers() {
  return (
    <section className="answers dark" data-rail="answers">
      <div className="wrap answers-grid">
        <h2>
          <span data-rail="answers-title">Straight answers.</span>
        </h2>
        <i className="answers-perch" data-perch="-0.5" aria-hidden="true" />
        <div data-rail="answers-list">
          {answers.map((item, i) => (
            <details key={item.question} open={i === 0}>
              <summary>
                {item.question}
                <SelectionMark />
              </summary>
              <p>
                {item.answer}
                {item.href && (
                  <>
                    {" "}
                    <Link href={item.href}>{item.label}</Link>
                  </>
                )}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
