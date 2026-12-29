import type { ReactNode } from "react";
import Link from "next/link";
import type { PageCopy } from "@/lib/content";
import { Cite, Sources } from "../parts/sources";
import { Band, BandHead, Ending, Scene, Tiles } from "../scene";

type Method = {
  name: string;
  market: { label: string; href: string };
  ground: "dark" | "lime" | "paper";
  about: string;
  steps: string[];
  facts: { name: string; text: ReactNode; sources?: string[] }[];
};

const methods: Method[] = [
  {
    name: "MTN Mobile Money",
    market: { label: "Ghana", href: "/markets/ghana" },
    ground: "lime",
    about:
      "A wallet that belongs to a phone number. It is run by MTN’s own company, one of five wallet issuers on the central bank’s list.",
    steps: [
      "A request appears on the customer’s phone.",
      "They approve or reject it, in the app or through the phone’s menu.",
      "Until they do, the payment is pending.",
    ],
    facts: [
      {
        name: "How much fits",
        text: "GHS 10,000, 150,000 or 300,000 a month, depending on how well the customer has been identified.",
        sources: ["gh_limits"],
      },
      {
        name: "Good to know",
        text: "Wallets of different networks reach each other. They did so 290\u00a0million times in 2025.",
        sources: ["gh_networks"],
      },
      {
        name: "With us",
        text: "The first method we are preparing. Not connected yet.",
      },
    ],
  },
  {
    name: "Yape",
    market: { label: "Peru", href: "/markets/peru" },
    ground: "dark",
    about:
      "An app by Banco de Crédito del Perú. By its owner’s count 17 million people used it in September 2026.",
    steps: [
      "The customer switches on online purchases in their profile, once.",
      "They approve the purchase in the app, or type a code from it.",
      "The code works once and changes every two minutes.",
    ],
    facts: [
      {
        name: "How much fits",
        text: "S/2,000 of online purchases a day.",
        sources: ["yape_approve"],
      },
      {
        name: "Good to know",
        text: "Three wrong codes close online purchases for 24 hours. Your support team will hear about it.",
        sources: ["yape_block"],
      },
      {
        name: "Subscriptions",
        text: "A customer can link Yape to a shop once. Later payments are taken automatically.",
        sources: ["yape_link"],
      },
      {
        name: "With us",
        text: "The terms for businesses are being confirmed. Not connected yet.",
      },
    ],
  },
  {
    name: "Plin",
    market: { label: "Peru", href: "/markets/peru" },
    ground: "paper",
    about:
      "Not an app of its own but a function inside the apps of several banks, BBVA, Interbank and Scotiabank among them.",
    steps: [
      "The customer opens the app of their own bank.",
      "They choose a phone number or scan a code.",
      "They type the amount and confirm.",
    ],
    facts: [
      {
        name: "How much fits",
        text: "S/500 a payment and S/2,000 a day. A bank may set less.",
        sources: ["plin_limits"],
      },
      {
        name: "Good to know",
        text: "Yape and Plin have been obliged to work with each other since 2023.",
        sources: ["pe_together"],
      },
      {
        name: "With us",
        text: "We have found no official description of Plin at an online checkout, so this is an open question.",
      },
    ],
  },
  {
    name: "Mobile money",
    market: { label: "Tanzania", href: "/markets/tanzania" },
    ground: "dark",
    about:
      "Six wallets share the market. M-\u2060Pesa and Mixx by Yas hold almost three quarters of the accounts.",
    steps: [
      "The customer opens their wallet.",
      "They type the shop’s number, the Lipa Namba, or scan its code.",
      "They check the name and the fee and confirm with a PIN.",
    ],
    facts: [
      {
        name: "How much fits",
        text: "M-Pesa: TZS 1, 5 or 50\u00a0million a day, depending on the papers the customer has shown.",
        sources: ["tz_limits"],
      },
      {
        name: "Good to know",
        text: "The government levy is on cash withdrawals. Paying a shop carries none.",
        sources: ["tz_levy"],
      },
      {
        name: "With us",
        text: "Being studied. No partner has been chosen.",
      },
    ],
  },
];
const about: Record<string, string[]> = {
  "MTN Mobile Money": ["gh_issuers", "mtn_request"],
  Yape: ["yape_results", "yape_code"],
  Plin: ["pe_together"],
  "Mobile money": ["tz_accounts", "tz_paying"],
};
const sources = [
  ...new Set(
    methods.flatMap((method) => [
      ...about[method.name],
      ...method.facts.flatMap((fact) => fact.sources ?? []),
    ]),
  ),
];

export function MethodsPage({ page }: { page: PageCopy }) {
  return (
    <>
      <Scene
        surface="paper"
        still="handset"
        crumbs={[{ label: "Payments", href: "/payments" }]}
        title={page.h1}
        lead={page.summary}
      />
      <Band surface="paper" className="methods-band">
        <ol className="method-stack">
          {methods.map((method, i) => (
            <li
              key={method.name}
              className={`method ${method.ground}`}
              style={{ "--i": i } as React.CSSProperties}
            >
              <header>
                <h2>{method.name}</h2>
                <Link className="chip" href={method.market.href}>
                  {method.market.label}
                </Link>
              </header>
              <p className="lead">
                {method.about}
                <Cite of={about[method.name]} among={sources} />
              </p>
              <ol className="method-steps">
                {method.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <dl>
                {method.facts.map((fact) => (
                  <div key={fact.name}>
                    <dt>{fact.name}</dt>
                    <dd>
                      {fact.text}
                      {fact.sources && (
                        <Cite of={fact.sources} among={sources} />
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ol>
      </Band>
      <Band surface="lime">
        <BandHead title="What your checkout needs." />
        <Tiles
          tiles={[
            {
              title: "A phone number field",
              text: "For the number of the wallet, which is not always the number the customer calls from.",
            },
            {
              title: "A waiting screen",
              text: "“Look at your phone.” Say how long you will wait and what happens afterwards.",
            },
            {
              title: "A way out",
              text: "Another method, for people whose limit is too low or whose wallet does not answer.",
            },
          ]}
        />
      </Band>
      <Sources ids={sources} />
      <Ending
        title="Which wallet do your customers use?"
        text="Ask ten of them. It is better than any market report."
        cta={page.primaryCta}
        more={{
          label: "Six questions for any method",
          href: "/resources/local-payment-methods",
        }}
      />
    </>
  );
}
