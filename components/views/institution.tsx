import Link from "next/link";
import { countries, marketStageLabel, type PageCopy } from "@/lib/content";
import { CustodyMap } from "../parts/custody-map";
import { ContextLink } from "../providers";
import { Band, BandHead, Ending, Questions, Scene, Tiles } from "../scene";

type Part = "does" | "helps" | null;
/** Who is in charge of what: the merchant, VolumeRail, the processor. */
const duties: { task: string; parts: [Part, Part, Part] }[] = [
  { task: "Holds the payment licence", parts: [null, null, "does"] },
  { task: "Holds the money", parts: [null, null, "does"] },
  { task: "Moves the money", parts: [null, null, "does"] },
  { task: "Accepts or refuses a business", parts: [null, "helps", "does"] },
  {
    task: "Asks for a payment, approves a payout",
    parts: ["does", null, null],
  },
  { task: "Runs the API, limits and approvals", parts: [null, "does", null] },
  {
    task: "Finds out what happened to an unknown payment",
    parts: [null, "does", "helps"],
  },
  { task: "Provides the statement that counts", parts: [null, null, "does"] },
  { task: "Matches the records", parts: ["helps", "does", null] },
  { task: "Knows the customer and answers them", parts: ["does", null, null] },
];
const sides = ["You", "VolumeRail", "Licensed processor"] as const;
const partLabel = { does: "In charge", helps: "Helps" };

export function TrustPage({ page }: { page: PageCopy }) {
  return (
    <>
      <Scene
        surface="lime"
        still="gates"
        title={page.h1}
        lead={page.summary}
        cta={page.primaryCta}
      />
      <Band surface="lime" className="custody-band">
        <h2>Signals on thin lines, money on the rail.</h2>
        <CustodyMap drawn />
      </Band>
      <Band surface="paper">
        <BandHead title="Ten jobs, one owner each.">
          <p>
            If two companies are in charge of the same thing, nobody is. This is
            the split we are putting into the contracts.
          </p>
        </BandHead>
        <table className="duties">
          <caption className="sr-only">
            Who is in charge of each part of a payment
          </caption>
          <thead>
            <tr>
              <td />
              {sides.map((side) => (
                <th key={side} scope="col">
                  {side}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {duties.map((duty) => (
              <tr key={duty.task}>
                <th scope="row">{duty.task}</th>
                {duty.parts.map((part, i) => (
                  <td key={sides[i]} data-part={part ?? "none"}>
                    {part && (
                      <span data-side={sides[i]}>{partLabel[part]}</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="band-links">
          <li>
            <Link
              className="link-line"
              href="/resources/licensed-payment-providers-ghana"
            >
              How to check any provider’s licence in Ghana
            </Link>
          </li>
        </ul>
      </Band>
      <Band surface="dark">
        <div className="band-split">
          <div>
            <h2>What is not finished.</h2>
            <p className="lead">
              You would find out anyway. No route is live until all of this is
              done.
            </p>
          </div>
          <ul className="open-list">
            <li>
              <strong>The contract with the first processor.</strong> When it is
              signed, the processor and its licence will be named here.
            </li>
            <li>
              <strong>The permissions in Ghana,</strong> and how the law
              describes our own part in the service.
            </li>
            <li>
              <strong>The first merchant.</strong> A licensed business that the
              processor has checked and accepted.
            </li>
            <li>
              <strong>The published API.</strong> Until then our documentation
              is a design, and says so.
            </li>
            <li>
              <strong>The legal texts of this site.</strong> They are not
              approved yet, so the contact form is not open to everybody.
            </li>
          </ul>
        </div>
      </Band>
      <Band surface="paper">
        <div className="band-split">
          <div>
            <h2>Not offered at launch.</h2>
            <p className="lead">
              A short list of things that would have to be built, licensed or
              paid for first.
            </p>
          </div>
          <ul className="absent">
            {[
              "Currency conversion",
              "Card payments",
              "Cash",
              "Stablecoins",
              "Shared accounts for several merchants",
              "Loans and advances",
              "A guarantee that every payout succeeds",
            ].map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </Band>
      <Questions
        surface="dark"
        title="What a careful buyer asks."
        items={[
          {
            question: "What if VolumeRail disappears?",
            answer:
              "Your money is not with us. It sits with the processor, under a contract that names you, and you keep your claim on it there. You would lose our tools, not your balance.",
          },
          {
            question: "Can VolumeRail move my money by itself?",
            answer:
              "Instructions follow the limits and approvals you set. Large payouts, new recipients and a new settlement account can need a second person on your side.",
          },
          {
            question: "Which certificates do you have?",
            answer:
              "None that we could show you today. When there is one, it will be named here with its scope and date.",
          },
          {
            question: "Can I see the contract before I commit?",
            answer:
              "Yes, that is what the first conversations are for. Ask about any part of the arrangement and you will get an answer in writing, or the words “not yet”.",
          },
        ]}
      />
      <Ending
        title="Ask the uncomfortable question."
        text="Licences, contracts, access, incidents: tell us what you have to check."
        cta={page.primaryCta}
        more={{
          label: "See when a payment goes wrong",
          href: "/payments/when-it-goes-wrong",
        }}
      />
    </>
  );
}

export function CompanyPage({ page }: { page: PageCopy }) {
  return (
    <>
      <Scene surface="dark" still="vee" title={page.h1} lead={page.summary} />
      <Band surface="paper">
        <div className="two-sides">
          <div>
            <h2>What we do</h2>
            <ul className="ticks">
              <li>One connection to a licensed processor in each country</li>
              <li>Limits, approvals and a record of who decided what</li>
              <li>An honest status for every payment, unknown included</li>
              <li>Statements matched line by line</li>
              <li>Somebody who finds out what happened when it is not clear</li>
            </ul>
          </div>
          <div>
            <h2>What we leave to others</h2>
            <ul className="ticks is-other">
              <li>Holding your money</li>
              <li>Moving it</li>
              <li>The payment licence that this needs</li>
              <li>Lending and currency exchange</li>
              <li>Your relationship with your customers</li>
            </ul>
          </div>
        </div>
      </Band>
      <Band surface="lime">
        <BandHead title="How we decide." />
        <Tiles
          wide
          tiles={[
            {
              title: "One country done properly",
              text: "Before the next: a named processor, a confirmed licence and books that balance.",
            },
            {
              title: "Say what is missing",
              text: "An open question stays visible on the page, also when it costs us a customer.",
            },
            {
              title: "Money before speed",
              text: "When it is not clear whether a payment went through, we wait. A second one is hard to get back.",
            },
            {
              title: "No borrowed permissions",
              text: "A business needs the right to operate where its customers are. We do not look for ways around that.",
            },
          ]}
        />
      </Band>
      <Band surface="dark">
        <BandHead title="Where we are.">
          <p>
            There are no customer logos, volumes or uptime figures here. There
            will be none to show before the first route is live.
          </p>
        </BandHead>
        <ol className="stage-list">
          {countries.map((country) => (
            <li key={country.id} data-stage={country.stage}>
              <Link href={`/markets/${country.id}`}>{country.name}</Link>
              <span>{marketStageLabel(country.stage)}</span>
            </li>
          ))}
        </ol>
      </Band>
      <Ending
        title="Build the first route with us."
        text="We are looking for a licensed merchant and a licensed processor in Ghana."
        cta={page.primaryCta}
        more={{ label: "For processors", href: "/partners" }}
      />
    </>
  );
}

export function PartnersPage({ page }: { page: PageCopy }) {
  return (
    <>
      <Scene
        surface="lime"
        still="link"
        title={page.h1}
        lead={page.summary}
        cta={page.primaryCta}
      />
      <Band surface="paper">
        <div className="band-split">
          <div>
            <h2>What we will ask you.</h2>
            <p className="lead">
              The same list goes to every processor. If something on it is not
              possible, say so early and we will look at what that means.
            </p>
          </div>
          <ol className="numbered">
            <li>Which company holds the licence, and for which services?</li>
            <li>Which businesses may you accept, and which not?</li>
            <li>
              Does each merchant get a position of its own, with a statement?
            </li>
            <li>May a merchant allow us to send instructions on its behalf?</li>
            <li>Does every payment keep one number that never changes?</li>
            <li>What happens when the same instruction arrives twice?</li>
            <li>
              When does your day end, and when does money leave for the bank?
            </li>
            <li>What is the full list of charges, including the rare ones?</li>
            <li>Who answers when a result stays unknown, and how soon?</li>
            <li>Can we break things in a test environment first?</li>
          </ol>
        </div>
      </Band>
      <Band surface="dark">
        <BandHead title="What you get." />
        <Tiles
          wide
          tiles={[
            {
              title: "Merchants with papers",
              text: "Companies that know what you will ask, and have collected it before the first call.",
            },
            {
              title: "Instructions sent once",
              text: "One reference, one instruction. No storm of repeats when your system is slow to answer.",
            },
            {
              title: "Fewer tickets",
              text: "Merchants see the state of a payment themselves and ask us first.",
            },
            {
              title: "Your name in the open",
              text: "You are named as the company that executes the payments and holds the money.",
            },
          ]}
        />
      </Band>
      <Band surface="paper">
        <BandHead title="Not a processor?" />
        <Tiles
          wide
          tiles={[
            {
              title: "You know merchants",
              text: "Tell us who they are, where their customers are and which licence they hold.",
            },
            {
              title: "You build software",
              text: "Shops, back offices, betting platforms, accounting. Tell us which part you cover and where a payment enters it.",
            },
          ]}
        />
        <p className="band-note">
          <ContextLink
            className="link-line"
            cta={{
              label: "Tell us about it",
              href: "/contact",
              purpose: "partner",
            }}
          />
        </p>
      </Band>
      <Ending
        title="Start with your licence and your countries."
        text="Two lines are enough for the first message."
        cta={page.primaryCta}
        more={{ label: "See who does what", href: "/trust" }}
      />
    </>
  );
}
