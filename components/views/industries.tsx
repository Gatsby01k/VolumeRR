import Link from "next/link";
import { papers } from "@/lib/domain/fit";
import type { PageCopy } from "@/lib/content";
import { Fit } from "../home/fit";
import {
  Band,
  BandHead,
  Ending,
  Outcomes,
  Questions,
  Scene,
  Steps,
  Tiles,
} from "../scene";
import { Still } from "../still";

const refusals = [
  "Activity that is forbidden where the customer is",
  "A betting licence from another country, on its own",
  "Payments shown to the customer under somebody else’s name",
  "One company collecting for others that nobody has checked",
];

export function IndustriesPage({ page }: { page: PageCopy }) {
  return (
    <>
      <Scene
        surface="paper"
        still="cross"
        title={page.h1}
        lead={page.summary}
      />
      <Band surface="paper" className="who-band">
        <div className="who-cards">
          <Link className="who-card is-dark" href="/industries/igaming">
            <Still
              file="loop"
              width="1100"
              height="1100"
              loading="lazy"
              decoding="async"
            />
            <h2>Licensed betting</h2>
            <p>
              Deposits in seconds, withdrawals without doubt. First in line.
            </p>
          </Link>
          <Link
            className="who-card is-lime"
            href="/industries/digital-businesses"
          >
            <Still
              file="digital"
              width="1100"
              height="1100"
              loading="lazy"
              decoding="async"
            />
            <h2>Digital businesses</h2>
            <p>Games, apps, courses, services and marketplaces.</p>
          </Link>
        </div>
      </Band>
      <Fit />
      <Band surface="dark">
        <div className="band-split">
          <div>
            <h2>What we refuse.</h2>
            <p className="lead">
              Whatever the volume. A payment service that hides one customer
              puts all the others at risk.
            </p>
          </div>
          <ul className="absent">
            {refusals.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </Band>
      <Ending
        title="Something else?"
        text="Describe it in two sentences. If it cannot work, we will say why."
        cta={page.primaryCta}
      />
    </>
  );
}

export function GamingPage({ page }: { page: PageCopy }) {
  return (
    <>
      <Scene
        surface="dark"
        still="loop"
        crumbs={[{ label: "For you", href: "/industries" }]}
        title={page.h1}
        lead={page.summary}
        cta={page.primaryCta}
      />
      <Band surface="paper">
        <BandHead title="Money in, before the match.">
          <p>
            A deposit is credited when the processor confirms it, not when the
            player’s screen says so.
          </p>
        </BandHead>
        <Steps
          steps={[
            {
              title: "Amount",
              text: "The player chooses how much, within the limits you set.",
              who: "Your site or app",
            },
            {
              title: "Approval",
              text: "The request opens in their wallet and they confirm it there.",
              who: "The player",
            },
            {
              title: "Proof",
              text: "The processor confirms the money under your reference.",
              who: "The licensed processor",
            },
            {
              title: "Credit",
              text: "You add it to the player’s balance, once.",
              who: "Your system",
            },
          ]}
        />
      </Band>
      <Band surface="lime">
        <BandHead title="Money out, after the win.">
          <p>
            Withdrawals leave from money you already have at the processor.
            Deposits you still expect do not count.
          </p>
        </BandHead>
        <Steps
          steps={[
            {
              title: "Request",
              text: "The player asks for a withdrawal and you check it.",
              who: "The player and you",
            },
            {
              title: "Approval",
              text: "Large amounts and new numbers can wait for a second person.",
              who: "Your team",
            },
            {
              title: "One instruction",
              text: "It is sent once. Without an answer it stays unknown and is not repeated.",
              who: "VolumeRail",
            },
            {
              title: "Receipt",
              text: "The processor’s record shows that it reached the wallet.",
              who: "The licensed processor",
            },
          ]}
        />
      </Band>
      <Band surface="dark">
        <BandHead title="What your support desk will hear.">
          <p>
            Three messages, and what your team could answer with a straight
            face.
          </p>
        </BandHead>
        <Outcomes
          caption="What players say and what support can answer"
          heads={["The player says", "You can see", "You can answer"]}
          rows={[
            {
              lamp: "off",
              name: "“I paid, where is my money?”",
              means:
                "Whether the request was approved, declined or never answered, and at what time.",
              todo: "“It was approved at 14:02 and credited at 14:03”, or “You were asked, but did not confirm.”",
            },
            {
              lamp: "open",
              name: "“My withdrawal is stuck.”",
              means:
                "That it was sent, that the answer is missing and that the money is set aside.",
              todo: "“It has been sent. We are waiting for proof and will not send it twice.”",
            },
            {
              lamp: "bad",
              name: "“You charged me twice.”",
              means:
                "Every request with your reference, and whether one or two were paid.",
              todo: "“There was one payment and one declined request”, or “You are right, here is the refund.”",
            },
          ]}
        />
      </Band>
      <Fit preset="betting" title="Would we accept you?" />
      <Band surface="paper">
        <div className="two-sides">
          <div>
            <h2>Have this ready</h2>
            <ul className="ticks">
              {papers.map((paper) => (
                <li key={paper}>{paper}</li>
              ))}
              <li>How you check the age and identity of players</li>
              <li>How a player can set limits or close the account</li>
            </ul>
          </div>
          <div>
            <h2>We refuse</h2>
            <ul className="ticks is-refused">
              {refusals.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </Band>
      <Questions
        surface="dark"
        items={[
          {
            question: "We hold a Curaçao or Malta licence. Is that enough?",
            answer:
              "Not by itself. It says nothing about the country where your players are. If that country asks for a licence of its own, you need that one, and the processor will ask for it too.",
          },
          {
            question: "Can you open a second route if the first one fails?",
            answer:
              "New payments may one day have a choice of routes. A payment that has already been sent never changes its route, because nobody could tell whether it was paid twice.",
          },
          {
            question: "Can winnings be paid while deposits are still arriving?",
            answer:
              "Only from money that is already confirmed. You see that amount before you approve anything.",
          },
          {
            question: "When can we start?",
            answer: (
              <>
                There is no date yet. Ghana comes first, and it opens when the
                contract, the permissions and the first merchant are in place.{" "}
                <Link href="/markets/ghana">See what is open in Ghana</Link>
              </>
            ),
          },
        ]}
      />
      <Ending
        title="Which licence do you hold?"
        text="Start with that. The rest is easier once we know it."
        cta={page.primaryCta}
        more={{
          label: "Licences, taxes and limits in Ghana",
          href: "/resources/betting-payments-ghana",
        }}
      />
    </>
  );
}

export function DigitalPage({ page }: { page: PageCopy }) {
  return (
    <>
      <Scene
        surface="paper"
        still="digital"
        crumbs={[{ label: "For you", href: "/industries" }]}
        title={page.h1}
        lead={page.summary}
        cta={page.primaryCta}
      />
      <Band surface="dark">
        <BandHead title="Same rail, different worries." />
        <Tiles
          wide
          tiles={[
            {
              title: "Games and apps",
              text: "Small amounts, many of them, and a buyer who expects the item at once. Release it on the confirmation, not on the click.",
            },
            {
              title: "Courses and memberships",
              text: "In Ghana the customer approves each payment, so plan a friendly reminder. In Peru they can link Yape to a shop once.",
            },
            {
              title: "Marketplaces",
              text: "You collect from many and pay many. Buyers’ money and sellers’ money need their own records from the first day.",
            },
            {
              title: "Services and freelancers",
              text: "Fewer payments, larger ones. The reference on the invoice is what finds the money again.",
            },
          ]}
        />
      </Band>
      <Band surface="lime">
        <BandHead title="Four stations to a paid order." />
        <Steps
          steps={[
            {
              title: "Choose",
              text: "The customer picks their wallet and types a number.",
              who: "Your checkout",
            },
            {
              title: "Approve",
              text: "They confirm on their own phone.",
              who: "The customer",
            },
            {
              title: "Confirm",
              text: "The processor’s record shows the money.",
              who: "The licensed processor",
            },
            {
              title: "Deliver",
              text: "You unlock what they bought, once.",
              who: "Your system",
            },
          ]}
        />
      </Band>
      <Fit preset="digital" title="Could it work for you?" />
      <Questions
        surface="dark"
        items={[
          {
            question: "Can we charge a subscription automatically?",
            answer:
              "It depends on the wallet. In Peru a customer can link Yape to a shop once, and later payments are taken automatically. Whether we can offer that is being confirmed. With the payment request we are preparing for Ghana, the customer approves each time.",
          },
          {
            question: "Can we pay our sellers through you?",
            answer:
              "That is what payouts are for: from your own confirmed money, to a named recipient, with a reason. Collecting on behalf of sellers has rules of its own in every country, so tell us how your contracts work.",
          },
          {
            question: "Do we need a local company?",
            answer:
              "It depends on the country and on the processor, which approves every business itself. We will tell you what it asks for as soon as it is confirmed.",
          },
        ]}
      />
      <Ending
        title="What do you sell, and where?"
        text="One link and one sentence are a good start."
        cta={page.primaryCta}
        more={{
          label: "What to prepare",
          href: "/resources/before-the-first-payment",
        }}
      />
    </>
  );
}
