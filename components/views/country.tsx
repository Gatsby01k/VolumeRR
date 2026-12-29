import Link from "next/link";
import type { CountryRecord } from "@/contracts/content-model";
import { papers } from "@/lib/domain/fit";
import { countryMethods, marketStageLabel, type PageCopy } from "@/lib/content";
import { foreign } from "@/lib/language";
import { marketFacts, sourcesOf, type MarketId } from "@/lib/market-facts";
import { cityOf } from "../footer";
import { LocalTime } from "../local-time";
import { Bars } from "../parts/bars";
import { Cite, Sources } from "../parts/sources";
import { ContextLink } from "../providers";
import { Band, BandHead, Ending, Tiles } from "../scene";
import { Still } from "../still";

const grounds: Record<MarketId, "paper" | "dark"> = {
  ghana: "paper",
  peru: "dark",
  tanzania: "paper",
};
/** Guides that say more about the rules of a market. */
const further: Partial<Record<MarketId, { label: string; href: string }[]>> = {
  ghana: [
    {
      label: "How to check a provider’s licence",
      href: "/resources/licensed-payment-providers-ghana",
    },
    {
      label: "Betting payments in Ghana",
      href: "/resources/betting-payments-ghana",
    },
  ],
  peru: [
    {
      label: "Payments for betting operators in Peru, in Spanish",
      href: "/resources/medios-de-pago-apuestas-peru",
    },
  ],
};

export function CountryPage({
  page,
  country,
}: {
  page: PageCopy;
  country: CountryRecord;
}) {
  const id = country.id as MarketId;
  const facts = marketFacts[id];
  const sources = sourcesOf(id);
  return (
    <>
      <section className={`scene country-scene ${grounds[id]}`}>
        <div className="wrap">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/markets">Markets</Link>
          </nav>
          <h1
            data-size={
              country.name.length > 6
                ? "long"
                : country.name.length < 5
                  ? "short"
                  : undefined
            }
          >
            {page.h1}
          </h1>
          <Still
            file={id}
            set={[
              [id, 960],
              [`${id}-l`, 1500],
            ]}
            when={[["(max-width: 599px)", id]]}
            sizes="(max-width: 999px) 100vw, 56vw"
            width="1500"
            height="1312"
            fetchPriority="high"
          />
          <div className="country-lead">
            <p className="stage-tag" data-stage={country.stage}>
              {marketStageLabel(country.stage)}
            </p>
            <p className="lead">{page.summary}</p>
            <ContextLink cta={page.primaryCta} />
          </div>
          <dl className="country-line">
            <div>
              <dt>Currency</dt>
              <dd>
                {country.currencyName}, {country.currency}
              </dd>
            </div>
            <div>
              <dt>Now in {cityOf(country.timeZone)}</dt>
              <dd>
                <LocalTime zone={country.timeZone} />
              </dd>
            </div>
            <div>
              <dt>Local methods</dt>
              <dd>
                {countryMethods(id)
                  .map((method) => method.name)
                  .join(", ")}
              </dd>
            </div>
            <div>
              <dt>Live routes</dt>
              <dd>None yet</dd>
            </div>
          </dl>
        </div>
      </section>
      <Band surface="dark" className="figures-band">
        <h2 className="sr-only">{country.name} in three figures</h2>
        <ul>
          {facts.figures.map((figure) => (
            <li key={figure.text}>
              <p className="figure-value">
                {figure.value}
                {figure.unit === "%" ? "%" : <small>{figure.unit}</small>}
              </p>
              <p className="lead">
                {figure.text}
                <Cite of={figure.source} among={sources} />
              </p>
            </li>
          ))}
        </ul>
      </Band>
      <Band surface="lime" className="paying-band">
        <div className="paying">
          <div>
            <h2>{facts.paying.title}</h2>
            <p className="lead">
              {facts.paying.text}
              <Cite of={facts.paying.sources} among={sources} />
            </p>
            <p className="band-note">{facts.paying.note}</p>
          </div>
          <Bars
            title={facts.chart.title}
            unit={facts.chart.unit}
            rows={facts.chart.rows}
          >
            <p>
              {facts.chart.note}
              <Cite of={facts.chart.sources} among={sources} />
            </p>
          </Bars>
        </div>
      </Band>
      <Band surface="paper">
        <BandHead title="What the rules say.">
          <p>
            The parts that matter to a merchant, in plain words. This is not
            legal advice.
          </p>
        </BandHead>
        <Tiles
          tiles={facts.rules.map((rule) => ({
            title: rule.title,
            text: (
              <>
                {rule.text}
                <Cite of={rule.source} among={sources} />
              </>
            ),
          }))}
        />
        {further[id] && (
          <ul className="band-links">
            {further[id].map((guide) => (
              <li key={guide.href}>
                <Link
                  className="link-line"
                  href={guide.href}
                  hrefLang={foreign(guide.href)}
                >
                  {guide.label}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Band>
      <Band surface="dark">
        <div className="band-split">
          <div>
            <h2>What has to be true first.</h2>
            <p className="lead">
              No payment runs in {country.name} until every line here is
              settled.
            </p>
          </div>
          <ul className="open-list">
            {facts.open.map((item) => (
              <li key={item.title}>
                <strong>{item.title}.</strong> {item.text}
              </li>
            ))}
          </ul>
        </div>
      </Band>
      <Band surface="paper">
        <div className="two-sides">
          <div>
            <h2>We will ask you</h2>
            <ul className="ticks">
              {country.setupQuestions.map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2>The processor will ask for</h2>
            <ul className="ticks">
              {papers.map((paper) => (
                <li key={paper}>{paper}</li>
              ))}
            </ul>
            <p className="band-note">
              <Link href="/resources/before-the-first-payment">
                The whole list, to tick off and print
              </Link>
            </p>
          </div>
        </div>
      </Band>
      <Sources ids={sources} />
      <Ending
        title={`Do you have customers in ${country.name}?`}
        text="Tell us what they pay for and which licence you hold."
        cta={page.primaryCta}
        more={{ label: "Compare all three markets", href: "/markets/compare" }}
      />
    </>
  );
}
