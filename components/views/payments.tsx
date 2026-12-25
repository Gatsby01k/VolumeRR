import Link from "next/link";
import { products, type PageCopy } from "@/lib/content";
import { CTA, FAQ, Section } from "../common";
import { Headline } from "../headline";
import { RailArt } from "../rail-art";

/** One drawing in three parts: each part is the page behind it. */
export function PaymentsPage({ page }: { page: PageCopy }) {
  return (
    <>
      <section className="payments-hero dark">
        <div className="wrap">
          <Headline text={page.h1} />
          <p className="lead">{page.summary}</p>
        </div>
        <ul className="one-flow">
          {products.map((product, i) => (
            <li key={product.id}>
              <Link href={`/payments/${product.slug}`}>
                <RailArt flow={product.id} className="runs" />
                <strong>{product.title}</strong>
                <span>{page.sections[i].body}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <Section light>
        <div className="duet">
          <div>
            <h2 className="thin">You define.</h2>
            <p>
              Business model, target countries, customer journey and the
              direction of funds.
            </p>
          </div>
          <div>
            <h2>We confirm.</h2>
            <p>
              Proposed scope, responsibilities, requirements and the next steps.
            </p>
            <Link className="link-line" href="/payments/methods">
              View local method context
            </Link>
          </div>
        </div>
      </Section>
      <FAQ items={page.faq} />
      <CTA cta={page.primaryCta} />
    </>
  );
}
