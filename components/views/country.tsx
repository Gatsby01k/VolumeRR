import Link from "next/link";
import {
  countryMethods,
  marketStageLabel,
  regions,
  type PageCopy,
} from "@/lib/content";
import type { CountryRecord } from "@/contracts/content-model";
import { BriefSummary, FlowPicker } from "../brief-builder";
import { CTA, Section } from "../common";
import { CountryPortrait } from "../country-hero";
import { FlatPortrait } from "../flat-portrait";
import type { MarketId } from "../gl/relief";
import { AddButton } from "../providers";
import { SunNote } from "../sun-note";

export function CountryPage({
  country,
  page,
}: {
  country: CountryRecord;
  page: PageCopy;
}) {
  const market = country.id as MarketId;
  const region = regions.find((r) => r.id === country.region);
  return (
    <>
      <section className="country-hero paper">
        <CountryPortrait
          market={market}
          fallback={<FlatPortrait market={market} />}
        />
        <div className="wrap">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/markets">Markets</Link>
            <Link href={`/markets/${country.region}`}>{region?.label}</Link>
          </nav>
          <h1>
            <span className="country-word" data-long={country.name.length > 6}>
              {country.name}.
            </span>{" "}
            <span className="thin">Build around the local flow.</span>
          </h1>
          <div className="country-hero-foot">
            <p className="lead">{page.summary}</p>
            <AddButton marketId={country.id} label={page.primaryCta.label} />
            <SunNote market={market} />
          </div>
        </div>
      </section>
      <Section light className="country-facts">
        <div className="split">
          <p className="denomination" aria-hidden="true">
            {country.currency}
          </p>
          <dl className="data-list">
            <div>
              <dt>Stage</dt>
              <dd>
                {marketStageLabel(country.stage)}
                <span className="small muted">{country.stageNote}</span>
              </dd>
            </div>
            <div>
              <dt>Currency</dt>
              <dd>
                {country.currency}
                <span className="small muted">{country.currencyName}</span>
              </dd>
            </div>
            <div>
              <dt>Products to scope</dt>
              <dd>Pay-ins, payouts, settlement</dd>
            </div>
            <div>
              <dt>Availability</dt>
              <dd>
                Not yet verified
                <span className="small muted">
                  Confirmed for each merchant setup before any live flow.
                </span>
              </dd>
            </div>
          </dl>
        </div>
      </Section>
      <Section className="country-methods">
        <div className="split">
          <div className="stack">
            <h2>How people here already pay.</h2>
            <p className="muted">
              These names describe the local market. Access through VolumeRail
              and merchant eligibility are confirmed separately.
            </p>
            <Link className="link-line" href="/payments/methods">
              View local method context
            </Link>
          </div>
          <ul className="method-names">
            {countryMethods(country.id).map((method) => (
              <li key={method.id}>
                <h3>{method.name}</h3>
                <p className="muted">
                  <span className="capitalize">
                    {method.category.replaceAll("_", " ")}
                  </span>{" "}
                  <a
                    href={method.contextSourceUrls[0]}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Read the primary source
                    <span className="sr-only"> for {method.name}</span>
                  </a>
                </p>
              </li>
            ))}
          </ul>
        </div>
      </Section>
      <Section light>
        <div className="split">
          <div className="stack">
            <h2>Four questions to settle first.</h2>
          </div>
          <ol className="questions">
            {country.setupQuestions.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ol>
        </div>
      </Section>
      <section className="section lime">
        <div className="wrap country-scope">
          <div>
            <h2>Define your {country.name} scope.</h2>
            <FlowPicker countryId={country.id} />
          </div>
          <div className="paper slip">
            <BriefSummary />
          </div>
        </div>
      </section>
      <CTA
        title={`Your ${country.name} flow. Start with the details.`}
        cta={{
          label: `Discuss ${country.name}`,
          href: "/contact",
          marketIds: [country.id],
        }}
      />
    </>
  );
}
