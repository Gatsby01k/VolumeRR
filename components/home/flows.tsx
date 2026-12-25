import Link from "next/link";
import { Still } from "../still";

const cards = [
  {
    id: "payins",
    href: "/payments/pay-ins",
    title: "Pay-ins",
    text: "Customers pay the way they already do. Each payment arrives under your own reference.",
  },
  {
    id: "payouts",
    href: "/payments/payouts",
    title: "Payouts",
    text: "Winnings, refunds and withdrawals leave from money you already have, and each one leaves once.",
  },
  {
    id: "settlement",
    href: "/payments/settlement",
    title: "Settlement",
    text: "What was collected, less the processor’s charges, goes from the processor to your bank. You can trace every line back.",
  },
];

export function FlowCards({ code = true }: { code?: boolean }) {
  // Without the fourth card they follow the title of the page itself.
  const Title = code ? "h3" : "h2";
  return (
    <div className="flow-cards" data-code={code}>
      {cards.map((card) => (
        <Link
          className={`flow-card is-${card.id}`}
          href={card.href}
          key={card.id}
          data-rail={`flow-${card.id}`}
        >
          <Still
            file={
              code || card.id !== "settlement" ? card.id : "settlement-wide-s"
            }
            width="1200"
            height="1000"
            loading="lazy"
            decoding="async"
            fetchPriority="low"
          />
          <Title className="flow-title">{card.title}</Title>
          <p>{card.text}</p>
        </Link>
      ))}
      {code && (
        <Link
          className="flow-card is-code"
          href="/developers"
          data-rail="flow-code"
        >
          <pre aria-hidden="true">
            <code>
              {"{\n  "}
              <b>&quot;reference&quot;</b>
              {`: "order_4821",\n  `}
              <b>&quot;status&quot;</b>
              {": "}
              <mark>&quot;unknown&quot;</mark>
              {",\n  "}
              <b>&quot;held&quot;</b>
              {`: "150.00",\n  `}
              <b>&quot;currency&quot;</b>
              {`: "GHS",\n  `}
              <b>&quot;send_again&quot;</b>
              {": false\n}"}
            </code>
          </pre>
          <h3 className="flow-title">For developers</h3>
          <p>
            One reference, honest statuses, signed notifications. The format
            shown is an example and not a published API.
          </p>
        </Link>
      )}
    </div>
  );
}

/** Money in, money out, money home. */
export function Flows() {
  return (
    <section className="flows paper" data-rail="flows">
      <div className="wrap">
        <h2>
          <span data-rail="flows-title">Money in. Money out. Money home.</span>
        </h2>
        <i className="flows-perch" data-perch="0.5" aria-hidden="true" />
        <FlowCards />
      </div>
    </section>
  );
}
