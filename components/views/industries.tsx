import Link from "next/link";
import type { PageCopy } from "@/lib/content";
import { CountryLinks, CTA, Section } from "../common";
import { Headline } from "../headline";
import { PlayerJourney } from "../player-journey";
import { ContextLink } from "../providers";
import { RailArt } from "../rail-art";

export function IndustriesPage({ page }: { page: PageCopy }) {
  const [gaming, digital, other] = page.sections;
  return (
    <>
      <section className="plain-hero dark">
        <div className="wrap">
          <Headline text={page.h1} />
          <p className="lead">{page.summary}</p>
        </div>
      </section>
      <div className="halves">
        <Link className="lime" href="/industries/igaming">
          <h2>{gaming.heading}</h2>
          <p>{gaming.body}</p>
        </Link>
        <Link className="paper" href="/industries/digital-businesses">
          <h2>{digital.heading}</h2>
          <p>{digital.body}</p>
        </Link>
      </div>
      <Section>
        <div className="closing-row">
          <div className="stack">
            <h2>{other.heading}</h2>
            <p className="lead muted">{other.body}</p>
          </div>
          <ContextLink cta={page.primaryCta} />
        </div>
      </Section>
    </>
  );
}

const movements = ["pay_in", "payout", "settlement"] as const;
const surfaces = ["paper", "lime", "dark"];

export function DigitalPage({ page }: { page: PageCopy }) {
  return (
    <>
      <section className="plain-hero dark">
        <div className="wrap">
          <Headline text={page.h1} />
          <p className="lead">{page.summary}</p>
        </div>
      </section>
      {page.sections.map((section, i) => (
        <section className={`stripe ${surfaces[i]}`} key={section.heading}>
          <RailArt flow={movements[i]} className="runs" />
          <div className="wrap">
            <h2>{section.heading}</h2>
            <p className="lead">{section.body}</p>
          </div>
        </section>
      ))}
      <Section light>
        <div className="split">
          <div className="stack">
            <h2>Where your customers are.</h2>
            <p className="muted">
              Each market has its own methods, fields and conditions.
            </p>
          </div>
          <CountryLinks />
        </div>
      </Section>
      <CTA cta={page.primaryCta} />
    </>
  );
}

export function GamingPage({ page }: { page: PageCopy }) {
  const [, eligible, refused] = page.sections;
  const rest = page.sections.filter(
    (section) => section !== eligible && section !== refused,
  );
  return (
    <>
      <PlayerJourney heading={page.h1} summary={page.summary} />
      <Section>
        <div className="duet">
          <div>
            <h2>{eligible.heading}</h2>
            <p>{eligible.body}</p>
          </div>
          <div>
            <h2>{refused.heading}</h2>
            <p>{refused.body}</p>
          </div>
        </div>
      </Section>
      <Section light>
        <dl className="terms">
          {rest.map((section) => (
            <div key={section.heading}>
              <dt>{section.heading}</dt>
              <dd>{section.body}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <CTA title="Discuss your player payment flow." cta={page.primaryCta} />
    </>
  );
}
