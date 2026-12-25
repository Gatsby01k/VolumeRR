import Link from "next/link";
import { pages } from "@/lib/content";
import { CTA, Section } from "../common";
import { CopyCode } from "../flow";
import { StateField } from "../state-field";
import { ContextLink } from "../providers";

export const docs = [
  {
    path: "/developers/integration-guide",
    name: "Integration guide",
    summary: "Align scope, fields and dependencies.",
  },
  {
    path: "/developers/payment-lifecycle",
    name: "Payment lifecycle",
    summary: "Connect instructions to outcomes.",
  },
  {
    path: "/developers/webhooks",
    name: "Webhooks",
    summary: "Plan delivery, retries and recovery.",
  },
  {
    path: "/developers/reconciliation",
    name: "Reconciliation",
    summary: "Align records and resolve differences.",
  },
];
export const conceptualRecord = JSON.stringify(
  {
    reference: "your-internal-reference",
    stage: "processing",
    outcome: "not_yet_confirmed",
    next: "agree_authoritative_event",
  },
  null,
  2,
);

export function DevelopersPage() {
  return (
    <>
      <section className="developers-hero dark">
        <div className="wrap">
          <h1 className="shout">
            <span>Make the flow</span> <span>understandable.</span>
          </h1>
          <div className="developers-lead">
            <p className="lead">{pages.developers.summary}</p>
            <Link className="button" href="/developers/integration-guide">
              Explore integration guide
            </Link>
          </div>
        </div>
        <StateField />
      </section>
      <Section light id="get-started">
        <div className="split">
          <div className="stack">
            <h2>Start with the operating model.</h2>
            <p className="lead">Four areas to agree before writing code.</p>
          </div>
          <ul className="index-list">
            {docs.map((doc) => (
              <li key={doc.path}>
                <Link href={doc.path}>
                  <h3>{doc.name}</h3>
                  <p>{doc.summary}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Section>
      <section className="section lime" id="integration-brief">
        <div className="wrap split">
          <div className="stack">
            <h2>An accepted instruction is not a completed payment.</h2>
            <p>
              Agree event meanings, retry rules and reporting before
              implementation. The shape below is conceptual; the integration
              contract defines the real fields.
            </p>
            <p className="developers-topics">
              {[
                "Market and flow",
                "Required fields",
                "Event handling",
                "Reporting",
                "Test and launch criteria",
              ].join(". ")}
              .
            </p>
            <ContextLink
              cta={{
                label: "Start an integration brief",
                href: "/contact",
                purpose: "technical",
              }}
            />
          </div>
          <CopyCode code={conceptualRecord} />
        </div>
      </section>
      <CTA
        title="Discuss a technical integration."
        cta={{
          label: "Discuss technical scope",
          href: "/contact",
          purpose: "technical",
        }}
      />
    </>
  );
}
