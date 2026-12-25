import Link from "next/link";
import {
  countries,
  marketStageLabel,
  pages,
  type PageCopy,
} from "@/lib/content";
import { CTA, Section } from "../common";
import { FlatPortrait } from "../flat-portrait";
import type { MarketId } from "../gl/relief";
import { Headline } from "../headline";
import { Portraits } from "../portraits";
import { ContextLink } from "../providers";
import { RolesDiagram } from "../roles-diagram";

const absent = [
  "FX conversion",
  "Card payments",
  "Cash",
  "Stablecoin settlement",
  "Pooled accounts",
  "Unconditional payout guarantees",
];

export function TrustPage({ page }: { page: PageCopy }) {
  const [roles, funds, confirmed, , evidence] = page.sections;
  const unknown = pages.lifecycle.sections.find(
    (section) => section.heading === "Unknown outcomes",
  )!;
  return (
    <>
      <section className="trust-hero lime">
        <div className="wrap">
          <Headline text={page.h1} />
          <p className="lead">{roles.body}</p>
        </div>
        <RolesDiagram />
      </section>
      <Section light>
        <dl className="terms">
          <div>
            <dt>{funds.heading}</dt>
            <dd>{funds.body}</dd>
          </div>
          <div>
            <dt>When the result is unknown</dt>
            <dd>{unknown.body}</dd>
          </div>
          <div>
            <dt>{confirmed.heading}</dt>
            <dd>{confirmed.body}</dd>
          </div>
          <div>
            <dt>{evidence.heading}</dt>
            <dd>{evidence.body}</dd>
          </div>
        </dl>
      </Section>
      <section className="section dark absent">
        <div className="wrap">
          <h2>Not offered at launch.</h2>
          <ul>
            {absent.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>
      <CTA
        title="Ask for the evidence."
        body="Tell us which part of the arrangement you need to examine."
        cta={page.primaryCta}
      />
    </>
  );
}

export function CompanyPage({ page }: { page: PageCopy }) {
  return (
    <>
      <section className="company-hero dark">
        <div className="wrap">
          <h1 className="shout">
            <span>Built around</span> <span>the flow.</span>
          </h1>
          <p className="lead">{page.summary}</p>
        </div>
      </section>
      <section className="corridors paper">
        <h2 className="sr-only">Markets and their stage</h2>
        <Portraits
          markets={countries.map((country) => country.id as MarketId)}
          className="corridors-print"
          fallback={countries.map((country) => (
            <FlatPortrait
              key={country.id}
              market={country.id as MarketId}
              pitch={26}
            />
          ))}
        />
        <ul className="wrap">
          {countries.map((country) => (
            <li key={country.id}>
              <Link href={`/markets/${country.id}`}>
                <h3>{country.name}</h3>
                <p>{marketStageLabel(country.stage)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <Section light>
        <dl className="terms">
          {page.sections.map((section) => (
            <div key={section.heading}>
              <dt>{section.heading}</dt>
              <dd>{section.body}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <CTA cta={page.primaryCta} />
    </>
  );
}

export function PartnersPage({ page }: { page: PageCopy }) {
  const [provider, ...others] = page.sections;
  const start = others.pop()!;
  return (
    <>
      <section className="plain-hero dark">
        <div className="wrap">
          <Headline text={page.h1} />
          <p className="lead">{page.summary}</p>
        </div>
      </section>
      <section className="partner-seat lime">
        <div className="wrap split">
          <h2>{provider.heading}: the seat in the middle.</h2>
          <div className="stack">
            <p className="lead">{provider.body}</p>
            <ContextLink
              className="link-line"
              cta={{
                label: "Describe your licence and countries",
                href: "/contact",
                purpose: "partner",
              }}
            />
          </div>
        </div>
        <RolesDiagram />
      </section>
      <Section light>
        <div className="duet">
          {others.map((section) => (
            <div key={section.heading}>
              <h2>{section.heading}</h2>
              <p>{section.body}</p>
            </div>
          ))}
        </div>
      </Section>
      <CTA
        title="A clearer partnership starts here."
        body={start.body}
        cta={page.primaryCta}
      />
    </>
  );
}
