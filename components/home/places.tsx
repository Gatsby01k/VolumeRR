import { countries, countryMethods, marketStageLabel } from "@/lib/content";
import { LocalTime } from "../local-time";
import { ContextLink } from "../providers";
import { Still } from "../still";

/** What decides whether a route can open, per market: shown as it stands. */
const open: Record<string, string> = {
  ghana: "Waiting for: processor contract, permissions, first merchant",
  peru: "Waiting for: registration, payment roles, settlement in soles",
  tanzania: "Waiting for: rules, licence scope, a partner",
};

export function PlaceCards({
  title: Title = "h3",
}: {
  /** The level below the heading that stands over the cards. */
  title?: "h2" | "h3";
}) {
  return (
    <div className="place-list" data-rail="place-list">
      {countries.map((country) => (
        <article
          className="place"
          key={country.id}
          data-rail={`place-${country.id}`}
          data-stage={country.stage}
        >
          <Still
            file={country.id}
            width="960"
            height="840"
            loading="lazy"
            decoding="async"
          />
          <p className="place-stage">{marketStageLabel(country.stage)}</p>
          <Title className="place-name">{country.name}</Title>
          <dl>
            <div>
              <dt>Currency</dt>
              <dd>
                {country.currencyName}, {country.currency}
              </dd>
            </div>
            <div>
              <dt>Local time</dt>
              <dd>
                <LocalTime zone={country.timeZone} />
              </dd>
            </div>
            <div>
              <dt>Local methods</dt>
              <dd>
                {countryMethods(country.id)
                  .map((method) => method.name)
                  .join(", ")}
              </dd>
            </div>
          </dl>
          <p className="place-open">{open[country.id]}</p>
          <ContextLink
            className="link-line"
            cta={{
              label: `See ${country.name}`,
              href: `/markets/${country.id}`,
            }}
          />
        </article>
      ))}
    </div>
  );
}

export function Places() {
  return (
    <section className="places dark" data-rail="places">
      <div className="wrap">
        <header className="home-head">
          <h2>Three markets, one at a time.</h2>
          <p className="lead">
            We would rather open one market properly than list fifty. This is
            where each one stands today.
          </p>
        </header>
        <PlaceCards />
      </div>
    </section>
  );
}
