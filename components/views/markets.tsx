import Link from "next/link";
import { countries, marketStageLabel, type PageCopy } from "@/lib/content";
import {
  comparison,
  sourcesOfComparison,
  type MarketId,
} from "@/lib/market-facts";
import { PlaceCards } from "../home/places";
import { Cite, Sources } from "../parts/sources";
import {
  Band,
  BandHead,
  Ending,
  Questions,
  Scene,
  Steps,
  Tiles,
} from "../scene";
import { Still } from "../still";

export function MarketsPage({ page }: { page: PageCopy }) {
  return (
    <>
      <Scene
        surface="dark"
        title={page.h1}
        lead={page.summary}
        cta={page.primaryCta}
      />
      <Band surface="dark" className="places is-inner">
        <PlaceCards title="h2" />
      </Band>
      <Band surface="paper">
        <BandHead title="How a market opens.">
          <p>
            Four stations, and none of them can be skipped. This is where each
            country stands today.
          </p>
        </BandHead>
        <Steps
          steps={[
            {
              title: "Being studied",
              text: "We read the rules, look at how people pay and look for a licensed partner.",
              who: "Tanzania is here",
              picture: "tanzania-s",
            },
            {
              title: "Next candidate",
              text: "The questions are known. The answers are being confirmed one by one.",
              who: "Peru is here",
              picture: "peru-s",
            },
            {
              title: "First market",
              text: "The contract, the permissions and the first merchant are being prepared.",
              who: "Ghana is here",
              picture: "ghana-s",
            },
            {
              title: "Open",
              text: "Payments run for merchants whom the processor has checked and accepted.",
              who: "No market yet",
            },
          ]}
        />
      </Band>
      <Band surface="lime">
        <BandHead title="Read before you plan." />
        <Tiles
          tiles={[
            {
              title: "Side by side",
              text: "Ten questions, the same for all three, each answer with its source.",
              href: "/markets/compare",
            },
            {
              title: "How people pay",
              text: "What the customer sees on the phone, and how much fits.",
              href: "/payments/methods",
            },
            {
              title: "Before the first payment",
              text: "What a processor is likely to ask you for. To tick off and print.",
              href: "/resources/before-the-first-payment",
            },
          ]}
        />
      </Band>
      <Questions
        items={[
          {
            question: "Why only three?",
            answer:
              "Because each one needs its own licensed processor, contract, currency and rules. A flag on a map would be quick, and would tell you nothing.",
          },
          {
            question: "Our country is not here. What now?",
            answer:
              "Tell us. We choose the next market by its rules, by the partners we can find and by the businesses that ask for it.",
          },
          {
            question: "Can one market stand in for another?",
            answer:
              "No. A payment in Ghana cannot leave through Tanzania. Money, licences and processors stay in their own country.",
          },
          {
            question: "Do you exchange currencies between them?",
            answer:
              "No. Every market is paid in and settled in its own currency at launch.",
          },
        ]}
      />
      <Ending
        title="Where are your customers?"
        text="Name the country, even if it is not on this page."
        cta={page.primaryCta}
      />
    </>
  );
}

export function ComparePage({ page }: { page: PageCopy }) {
  const sources = sourcesOfComparison();
  return (
    <>
      <Scene
        surface="dark"
        crumbs={[{ label: "Markets", href: "/markets" }]}
        title={page.h1}
        lead={page.summary}
      />
      <Band surface="dark" className="versus-band">
        <table className="versus">
          <caption className="sr-only">
            Ghana, Peru and Tanzania compared by the same questions
          </caption>
          <thead>
            <tr>
              <td />
              {countries.map((country) => (
                <th scope="col" key={country.id}>
                  <Link href={`/markets/${country.id}`}>
                    <Still file={country.id} width="960" height="840" />
                    <span>{country.name}</span>
                  </Link>
                  <small className="stage-tag" data-stage={country.stage}>
                    {marketStageLabel(country.stage)}
                  </small>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Currency</th>
              {countries.map((country) => (
                <td key={country.id} data-side={country.name}>
                  {country.currencyName}, {country.currency}
                </td>
              ))}
            </tr>
            {comparison.map((row) => (
              <tr key={row.question}>
                <th scope="row">{row.question}</th>
                {countries.map((country) => {
                  const answer = row[country.id as MarketId];
                  return (
                    <td key={country.id} data-side={country.name}>
                      {answer.text}
                      {answer.source && (
                        <Cite of={answer.source} among={sources} />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="band-note">
          The accounts are counted differently in each country, so they show the
          habit and not a ranking.
        </p>
      </Band>
      <Sources ids={sources} />
      <Ending
        title="Which one is yours?"
        text="Tell us where you start, and what you hold there."
        cta={page.primaryCta}
        more={{ label: "How people pay", href: "/payments/methods" }}
      />
    </>
  );
}
