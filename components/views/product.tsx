import Link from "next/link";
import { products, type PageCopy } from "@/lib/content";
import type { ProductRecord } from "@/contracts/content-model";
import { CountryLinks, CTA, FAQ, Section } from "../common";
import { Headline } from "../headline";
import { SelectionMark } from "../icons";
import { AddButton } from "../providers";
import { RailArt } from "../rail-art";

const surfaces = { pay_in: "paper", payout: "lime", settlement: "dark" };
const pending = [
  [
    "Status reference",
    "Agree the reference, status meanings and recovery path for each instruction.",
  ],
  [
    "Follow-up owner",
    "Define who owns follow-up on pending items and unresolved outcomes.",
  ],
  [
    "Confirmation evidence",
    "Agree the authoritative event and reconciliation record.",
  ],
];

export function ProductPage({
  page,
  product,
}: {
  page: PageCopy;
  product: ProductRecord;
}) {
  const others = products.filter((item) => item.id !== product.id);
  return (
    <>
      <section className={`product-hero ${surfaces[product.id]}`}>
        <div className="wrap">
          <Headline text={page.h1} />
        </div>
        <RailArt flow={product.id} className="runs" />
        <div className="wrap product-hero-foot">
          <p className="lead">{page.summary}</p>
          <AddButton flowId={product.id} label={page.primaryCta.label} />
        </div>
      </section>
      <section className="section paper">
        <div className="wrap">
          <h2>Three stages, one question each.</h2>
          <ol className="stations">
            {product.stages.map((stage) => (
              <li key={stage.id}>
                <h3>{stage.label}</h3>
                <p>{stage.nextQuestion}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <Section>
        <div className="split">
          <div className="stack">
            <h2>The market changes the detail.</h2>
            <p className="muted">
              Choose the countries relevant to this flow. Availability and
              conditions are confirmed for your business.
            </p>
          </div>
          <CountryLinks flowId={[product.id]} />
        </div>
      </Section>
      <Section light>
        <div className="split">
          <div className="stack">
            <h2>When the outcome is pending.</h2>
            <p>
              Agree this before the first instruction, together with the{" "}
              <Link href="/developers/integration-guide">
                instruction fields
              </Link>
              , <Link href="/developers/payment-lifecycle">status events</Link>{" "}
              and{" "}
              <Link href="/developers/reconciliation">
                reconciliation records
              </Link>
              .
            </p>
          </div>
          <div>
            {pending.map(([title, body]) => (
              <details key={title}>
                <summary>
                  {title}
                  <SelectionMark />
                </summary>
                <p>{body}</p>
              </details>
            ))}
            {page.faq.map((item) => (
              <details key={item.question}>
                <summary>
                  {item.question}
                  <SelectionMark />
                </summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </Section>
      <nav className="other-products lime" aria-label="Other products">
        {others.map((item) => (
          <Link href={`/payments/${item.slug}`} key={item.id}>
            <RailArt flow={item.id} />
            <span>{item.title}</span>
          </Link>
        ))}
      </nav>
      <CTA
        title={`Bring the ${product.title.toLowerCase()} scope. We’ll start with the details.`}
        cta={{
          label: `Discuss ${product.title.toLowerCase()}`,
          href: "/contact",
          flowIds: [product.id],
        }}
      />
    </>
  );
}
