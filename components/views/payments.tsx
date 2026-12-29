import Link from "next/link";
import type { ProductRecord } from "@/contracts/content-model";
import { countries, type PageCopy } from "@/lib/content";
import { LanesDemo } from "../home/silence";
import { FlowCards } from "../home/flows";
import { Cases } from "../parts/cases";
import { troubles } from "../parts/troubles";
import { Desk } from "../parts/desk";
import { Statement } from "../parts/statement";
import {
  Band,
  BandHead,
  Ending,
  Outcomes,
  Questions,
  Scene,
  Steps,
  Tiles,
  type Outcome,
  type Step,
} from "../scene";

const discuss = { label: "Discuss your flow", href: "/contact" };

export function PaymentsPage({ page }: { page: PageCopy }) {
  return (
    <>
      <Scene
        surface="paper"
        still="payins"
        title={page.h1}
        lead={page.summary}
        cta={discuss}
      />
      <Band surface="paper" className="flows is-inner">
        <FlowCards code={false} />
      </Band>
      <Band surface="dark">
        <BandHead title="Where is the money right now?">
          <p>
            The first thing you see is what you have, who holds it and what
            waits for a person. Open a line to see its history.
          </p>
        </BandHead>
        <Desk />
        <p className="band-note">
          A preview of the merchant’s screen with invented figures. No route is
          live yet.
        </p>
      </Band>
      <Band surface="lime">
        <BandHead title="What you will pay for.">
          <p>
            There is no price list yet, because there is no live route to price.
            A quote will show these parts separately.
          </p>
        </BandHead>
        <Tiles
          tiles={[
            {
              title: "The processor’s charge",
              text: "For moving the money. It is set by your contract with the processor and appears on its statement.",
            },
            {
              title: "Our service fee",
              text: "For the API, the controls, the investigations and the matching. We invoice it. It never comes out of your settlement.",
            },
            {
              title: "What the law adds",
              text: "Taxes and levies differ by country and change. They are named in the quote with the date they were checked.",
            },
          ]}
        />
        <p className="band-note">
          <Link href="/resources/what-a-payment-costs">
            What to ask any provider about price
          </Link>
        </p>
      </Band>
      <Questions
        items={[
          {
            question: "Can we take only one of the three?",
            answer:
              "Pay-ins and settlement belong together, because collected money has to reach your bank. Payouts are optional and need your own funds at the processor first.",
          },
          {
            question: "Does VolumeRail hold the money at any point?",
            answer: (
              <>
                No. The licensed processor holds it and you keep a direct claim
                on it there. <Link href="/trust">See who does what</Link>
              </>
            ),
          },
          {
            question: "What happens when something goes wrong?",
            answer: (
              <>
                Each case has its own rule, and most of them begin with waiting
                for proof.{" "}
                <Link href="/payments/when-it-goes-wrong">
                  See what happens in seven cases
                </Link>
              </>
            ),
          },
          ...page.faq,
        ]}
      />
      <Ending
        title="Show us how your money moves."
        text="Two or three sentences are enough to start."
      />
    </>
  );
}

function MarketTiles({ text }: { text: Record<string, string> }) {
  return (
    <Tiles
      tiles={countries.map((country) => ({
        title: country.name,
        text: text[country.id],
        href: `/markets/${country.id}`,
      }))}
    />
  );
}

const payInSteps: Step[] = [
  {
    title: "You ask",
    text: "Your system sends an amount, the customer’s number and your own reference.",
    who: "Your system",
  },
  {
    title: "The phone rings",
    text: "The request opens in the wallet the customer already uses. There is no card form and no new account.",
    who: "The customer’s wallet",
  },
  {
    title: "They answer",
    text: "They approve with their own PIN, decline or do nothing. Neither you nor we ever see the PIN.",
    who: "The customer",
  },
  {
    title: "It is confirmed",
    text: "The processor’s record decides whether money moved. A screen that says “approved” does not.",
    who: "The licensed processor",
  },
  {
    title: "You deliver",
    text: "A signed notification arrives under your reference, and you can release the order.",
    who: "Your system",
  },
];
const payInOutcomes: Outcome[] = [
  {
    lamp: "good",
    name: "Paid",
    means: "The processor confirmed the money under your reference.",
    todo: "Release the order.",
  },
  {
    lamp: "bad",
    name: "Declined",
    means:
      "The customer said no, the PIN was wrong or there was not enough money.",
    todo: "Offer another method or a new request.",
  },
  {
    lamp: "off",
    name: "No answer",
    means: "The request ran out before anybody answered it.",
    todo: "Close the order if you like. Money can still arrive late, and it will be recorded.",
  },
  {
    lamp: "open",
    name: "Unknown",
    means:
      "The processor’s reply was lost, so nobody can say yet what happened.",
    todo: "Wait for the result. A second request could charge the customer twice.",
  },
  {
    lamp: "open",
    name: "Paid late",
    means: "The customer paid after the order had closed.",
    todo: "Decide: use it for a new order or send it back.",
  },
];

export function PayInsPage({
  page,
  product,
}: {
  page: PageCopy;
  product: ProductRecord;
}) {
  return (
    <>
      <Scene
        surface="dark"
        still="handset"
        crumbs={[{ label: "Payments", href: "/payments" }]}
        title={page.h1}
        lead={page.summary}
        cta={{ ...discuss, flowIds: [product.id] }}
      />
      <Band surface="paper">
        <BandHead title="From your request to a paid order.">
          <p>
            Five stations. The money moves between the third and the fourth, on
            the processor’s side.
          </p>
        </BandHead>
        <Steps steps={payInSteps} />
      </Band>
      <Band surface="dark">
        <BandHead title="Five answers, one meaning each.">
          <p>
            Your system and your support team see the same word for the same
            thing.
          </p>
        </BandHead>
        <Outcomes
          caption="What can come back after a pay-in"
          rows={payInOutcomes}
        />
      </Band>
      <Band surface="lime">
        <BandHead title="How it looks in each market." />
        <MarketTiles
          text={{
            ghana:
              "A mobile money request appears on the phone, and the customer confirms it with a PIN.",
            peru: "Customers know Yape and Plin from paying each other. How a business may use them is being confirmed.",
            tanzania:
              "Several mobile money networks share the market. We are still studying the rules.",
          }}
        />
      </Band>
      <Questions
        items={[
          {
            question: "How do refunds work?",
            answer:
              "A refund goes back to the wallet that paid and never exceeds the original amount. It has its own record and its own result, so an unknown refund is not sent a second time as a new payout.",
          },
          {
            question: "Do we have to show the customer anything?",
            answer:
              "Yes: that a request is on their phone, and how long you will wait for it. The approval itself happens in their wallet.",
          },
          ...page.faq,
        ]}
      />
      <Ending
        title="Where are your customers?"
        text="Tell us the country and what they pay for."
        cta={{ ...discuss, flowIds: [product.id] }}
        more={{ label: "See payouts", href: "/payments/payouts" }}
      />
    </>
  );
}

const payoutSteps: Step[] = [
  {
    title: "Fund it",
    text: "Payouts leave from your own money, already confirmed at the processor. Deposits you still expect do not count.",
    who: "You",
  },
  {
    title: "Name it",
    text: "Recipient, amount and purpose are fixed together. Change one of them and it is a different payout.",
    who: "Your system or your team",
  },
  {
    title: "Approve it",
    text: "You decide which payouts need a second person: large ones, new recipients or all of them.",
    who: "Your team",
  },
  {
    title: "Send it once",
    text: "The amount and the highest possible charge are set aside, then a single instruction goes to the processor.",
    who: "VolumeRail",
  },
  {
    title: "Prove it",
    text: "The processor’s record closes it. If the charge was lower, the difference comes back to you.",
    who: "The licensed processor",
  },
];
const payoutOutcomes: Outcome[] = [
  {
    lamp: "good",
    name: "Paid",
    means:
      "The processor confirmed that the money reached the recipient’s wallet or account.",
    todo: "Tell the recipient.",
  },
  {
    lamp: "bad",
    name: "Not paid",
    means:
      "The processor confirmed that nothing left. The amount is available again.",
    todo: "Correct the reason and create a new payout.",
  },
  {
    lamp: "open",
    name: "Unknown",
    means:
      "It was sent and no proof has come back. The amount stays set aside.",
    todo: "Do nothing. Sending it again is refused until the first one is settled.",
  },
  {
    lamp: "off",
    name: "Refused before sending",
    means:
      "Not enough confirmed money, a limit, or a recipient that failed a check.",
    todo: "Nothing left your account. Fix it and try again.",
  },
];

export function PayoutsPage({
  page,
  product,
}: {
  page: PageCopy;
  product: ProductRecord;
}) {
  return (
    <>
      <Scene
        surface="dark"
        still="payouts"
        crumbs={[{ label: "Payments", href: "/payments" }]}
        title={page.h1}
        lead={page.summary}
        cta={{ ...discuss, flowIds: [product.id] }}
      />
      <Band surface="paper">
        <BandHead title="Five stations before it counts as paid.">
          <p>
            Everything up to the fourth can still be stopped. After that only
            the processor’s record can say what happened.
          </p>
        </BandHead>
        <Steps steps={payoutSteps} />
      </Band>
      <Band surface="lime" className="lanes-band">
        <BandHead title="Lose a reply on purpose.">
          <p>
            One payout, no answer. Press “Send it again” and compare a simple
            retry with what our service is built to do.
          </p>
        </BandHead>
        <LanesDemo />
      </Band>
      <Band surface="dark">
        <BandHead title="Four ways it can end." />
        <Outcomes
          caption="What can come back after a payout"
          rows={payoutOutcomes}
        />
      </Band>
      <Questions
        items={[
          {
            question: "Can a payout be cancelled?",
            answer:
              "Until it is sent, yes. Afterwards a cancellation is only a request to the processor, and its answer decides. We do not promise a stop that may come too late.",
          },
          {
            question: "Does VolumeRail lend money for payouts?",
            answer:
              "No. There is no credit and no advance on expected deposits.",
          },
          ...page.faq,
        ]}
      />
      <Ending
        title="Who do you pay, and how often?"
        text="Winnings, refunds, sellers, staff: each has its own rules."
        cta={{ ...discuss, flowIds: [product.id] }}
        more={{ label: "See settlement", href: "/payments/settlement" }}
      />
    </>
  );
}

export function SettlementPage({
  page,
  product,
}: {
  page: PageCopy;
  product: ProductRecord;
}) {
  return (
    <>
      <Scene
        surface="lime"
        still="settlement"
        crumbs={[{ label: "Payments", href: "/payments" }]}
        title={page.h1}
        lead={page.summary}
        cta={{ ...discuss, flowIds: [product.id] }}
      />
      <Band surface="paper">
        <BandHead title="Read one line by line.">
          <p>
            Choose a line to see where it comes from. Then change what the bank
            received.
          </p>
        </BandHead>
        <Statement />
        <p className="band-note">An example with invented figures.</p>
      </Band>
      <Band surface="dark">
        <BandHead title="Four things agreed in writing first." />
        <Tiles
          wide
          tiles={[
            {
              title: "Who sends it",
              text: "The licensed processor that holds your money. It does not pass through a VolumeRail account.",
            },
            {
              title: "Where it goes",
              text: "To a bank account in your company’s name that has been verified. A new account needs a new approval by two people.",
            },
            {
              title: "When it leaves",
              text: "Days, cut-off times and holidays come from the processor’s contract. You get them before the first payment, not after the first delay.",
            },
            {
              title: "In which currency",
              text: "The local one. There is no currency conversion at launch, and no stablecoins.",
            },
          ]}
        />
      </Band>
      <Questions
        items={[
          {
            question: "When is a settlement finished?",
            answer:
              "When your bank’s statement shows the money. A transfer that left the processor is still on its way until then.",
          },
          {
            question: "Can we leave money there for payouts?",
            answer:
              "Yes. Payouts leave from your own money at the processor, so decide how much stays and settle the rest.",
          },
          {
            question: "Does your fee come out of the settlement?",
            answer:
              "No. We send an invoice for our service. Only the processor’s own charges appear in the statement.",
          },
          ...page.faq,
        ]}
      />
      <Ending
        title="Bring last month’s statement."
        text="Without names and numbers. It is the fastest way to see where your records disagree."
        cta={{ ...discuss, flowIds: [product.id] }}
        more={{
          label: "Match your records, step by step",
          href: "/resources/mobile-money-reconciliation",
        }}
      />
    </>
  );
}

export function WrongPage({ page }: { page: PageCopy }) {
  return (
    <>
      <Scene
        surface="paper"
        still="unknown"
        crumbs={[{ label: "Payments", href: "/payments" }]}
        title={page.h1}
        lead={page.summary}
      />
      <Band surface="paper">
        <BandHead title="Pending, and no answer?">
          <p>Five things to do, in this order, whoever your provider is.</p>
        </BandHead>
        <Steps
          steps={[
            {
              title: "Do not pay again",
              text: "A second try can take the money twice. Wait for the answer to the first one.",
              who: "You and your customer",
            },
            {
              title: "Look in the wallet",
              text: "The customer opens the history in the wallet itself. A text message or a screenshot proves nothing.",
              who: "Your customer",
            },
            {
              title: "Ask by reference",
              text: "Send the reference, the amount, the number and the time. Ask whether the money moved.",
              who: "You",
            },
            {
              title: "Wait for a final answer",
              text: "Paid or failed. “Pending” is not an answer, however long it lasts.",
              who: "The provider",
            },
            {
              title: "Check the statement",
              text: "If it disagrees with the screen, the statement decides. Release the order or send the money back.",
              who: "You",
            },
          ]}
        />
        <p className="band-note">
          Is it your own payment that is stuck? Write to the shop first, then to
          your wallet. No payment runs through VolumeRail yet, so it cannot be
          with us.
        </p>
      </Band>
      <Band surface="dark">
        <BandHead title="Choose the trouble.">
          <p>
            These are the rules the service is being built on. They hold for a
            single payment and for a thousand.
          </p>
        </BandHead>
        <Cases cases={troubles} />
      </Band>
      <Band surface="lime" className="lanes-band">
        <BandHead title="Try the most expensive one.">
          <p>
            A payout goes out and the reply gets lost. See what a second try
            costs.
          </p>
        </BandHead>
        <LanesDemo />
      </Band>
      <Band surface="paper">
        <BandHead title="Three rules behind all of them." />
        <Tiles
          tiles={[
            {
              title: "Accepted is not paid",
              text: "A processor that takes an instruction has promised to try. Only its record of the movement counts.",
            },
            {
              title: "Time proves nothing",
              text: "A payment does not turn into a failure because an hour has passed. It stays open until there is evidence.",
            },
            {
              title: "History stays",
              text: "A correction is a new entry next to the old one. Nothing is overwritten to make the books look tidy.",
            },
          ]}
        />
      </Band>
      <Ending
        title="Which of these happened to you?"
        text="Tell us about the payment you never got to the bottom of."
        more={{
          label: "Read the payment lifecycle",
          href: "/developers/payment-lifecycle",
        }}
      />
    </>
  );
}
