import Link from "next/link";
import type { PageCopy } from "@/lib/content";
import { talkHref } from "@/lib/domain/talk";
import { foreign } from "@/lib/language";
import { Checklist } from "../parts/checklist";
import { Quotes } from "../parts/quotes";
import { Band, BandHead, Ending, Questions, Scene, Tiles } from "../scene";
import { NextRead, Reading } from "./article";
import { docs } from "./developers";

export const guides = [
  {
    href: "/resources/what-a-payment-costs",
    title: "What a payment really costs",
    text: "Put two quotes side by side on your own numbers.",
  },
  {
    href: "/resources/before-the-first-payment",
    title: "Before the first payment",
    text: "What a processor asks for. To tick off and print.",
  },
  {
    href: "/payments/when-it-goes-wrong",
    title: "When it goes wrong",
    text: "Seven troubles, and who does what in each of them.",
  },
  {
    href: "/resources/licensed-payment-providers-ghana",
    title: "Is it licensed in Ghana?",
    text: "How to check a provider, and what it may do with your money.",
  },
  {
    href: "/resources/betting-payments-ghana",
    title: "Betting payments in Ghana",
    text: "Licences, taxes, wallet limits and what to ask.",
  },
  {
    href: "/resources/medios-de-pago-apuestas-peru",
    title: "Pagos para apuestas en\u00a0el\u00a0Perú",
    text: "In Spanish. The law, taxes, Yape, Plin and what to ask.",
  },
  {
    href: "/resources/mobile-money-reconciliation",
    title: "Matching mobile money",
    text: "Seven steps a day, with an example to check.",
  },
  {
    href: "/resources/local-payment-methods",
    title: "Choosing a local method",
    text: "Six questions to ask before a logo goes on your checkout.",
  },
  {
    href: "/resources/pay-ins-vs-payouts",
    title: "Pay-in or payout?",
    text: "Both side by side, and the other words for them.",
  },
  {
    href: "/resources/settlement-readiness",
    title: "Ready for settlement",
    text: "What to agree on before money goes to your bank.",
  },
];

/** Titles as large as the page allows, one under another. */
function Shelf({
  items,
}: {
  items: { href: string; title: string; text: string }[];
}) {
  return (
    <ul className="shelf">
      {items.map((item) => (
        <li key={item.href}>
          <Link href={item.href} hrefLang={foreign(item.href)}>
            <strong lang={foreign(item.href)}>{item.title}</strong>
            <span>{item.text}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ResourcesPage({ page }: { page: PageCopy }) {
  return (
    <>
      <Scene
        surface="dark"
        still="ask"
        title={page.h1}
        lead={page.summary}
        cta={page.primaryCta}
      />
      <Band surface="paper" className="shelf-band">
        <Shelf items={guides} />
      </Band>
      <Band surface="lime">
        <BandHead title="For the team that builds it.">
          <p>
            Written as a design, before the API is published. The rules will
            hold, the names may change.
          </p>
        </BandHead>
        <Tiles
          tiles={docs.map((doc) => ({
            title: doc.name,
            text: doc.summary,
            href: doc.path,
          }))}
        />
      </Band>
      <Ending
        title="Missing a question?"
        text="Send it to us. If we know the answer, it becomes the next guide."
        cta={{ label: "Say hello", href: "/contact", about: "question" }}
        more={{ label: "Compare three markets", href: "/markets/compare" }}
      />
    </>
  );
}

export function SupportPage({ page }: { page: PageCopy }) {
  return (
    <>
      <Scene surface="lime" title={page.h1} lead={page.summary} />
      <Band surface="paper" className="shelf-band">
        <Shelf
          items={[
            {
              href: talkHref({ href: "/contact" }),
              title: "I want to accept or send money",
              text: "Your business, your country, your question.",
            },
            {
              href: talkHref({ href: "/contact", about: "integration" }),
              title: "I am building the integration",
              text: "Questions about the documents, the statuses or your own case.",
            },
            {
              href: talkHref({ href: "/contact", about: "papers" }),
              title: "I have to check you first",
              text: "Who holds the money, what is signed and what is not finished yet.",
            },
          ]}
        />
      </Band>
      <Questions
        surface="dark"
        items={[
          {
            question: "My payment is stuck. Can you look at it?",
            answer:
              "No route of ours is live, so it cannot have gone through us. Write to the shop or the wallet you paid with. If somebody told you it was VolumeRail, tell us who.",
          },
          {
            question: "Somebody asked me for a PIN in your name.",
            answer:
              "Do not give it to them. We never ask for a PIN, a password or a card number, and neither does this site.",
          },
          ...page.faq,
        ]}
      />
      <Ending
        title="Rather read first?"
        text="Most first questions are answered in the guides."
        cta={{ label: "Open the guides", href: "/resources" }}
      />
    </>
  );
}

export function CostPage({ page }: { page: PageCopy }) {
  return (
    <>
      <Scene
        surface="lime"
        crumbs={[{ label: "Guides", href: "/resources" }]}
        title={page.h1}
        lead={page.summary}
      />
      <Band surface="lime" className="quotes-band">
        <Quotes />
      </Band>
      <Reading page={page} />
      <NextRead href={guides[1].href} name={guides[1].title} />
    </>
  );
}

export function StartPage({ page }: { page: PageCopy }) {
  return (
    <>
      <Scene
        surface="paper"
        crumbs={[{ label: "Guides", href: "/resources" }]}
        title={page.h1}
        lead={page.summary}
      />
      <Band surface="paper" className="checklist-band">
        <Checklist />
      </Band>
      <Band surface="dark">
        <BandHead title="Why they ask." />
        <Tiles
          tiles={[
            {
              title: "They answer for you",
              text: "A licensed processor has to know whose money it moves. If it cannot explain a merchant to its supervisor, it loses the licence, not you.",
            },
            {
              title: "Numbers set the limits",
              text: "What you say about usual and large payments decides what will look strange later. An honest guess saves you a blocked Friday evening.",
            },
            {
              title: "People stop mistakes",
              text: "Two names for payouts mean that one tired person cannot send a month’s money to the wrong number.",
            },
          ]}
        />
      </Band>
      <NextRead href={guides[2].href} name={guides[2].title} />
    </>
  );
}
