import Link from "next/link";
import { pages, type PageCopy } from "@/lib/content";
import { CopyCode } from "../flow";
import { Headline } from "../headline";
import { ContextLink } from "../providers";
import { conceptualRecord, docs } from "./developers";

const plain = (heading: string) => heading.replace(/^\d+\.\s*/, "");
const reading = [
  "/resources/local-payment-methods",
  "/resources/pay-ins-vs-payouts",
  "/resources/settlement-readiness",
];

export function ArticlePage({
  page,
  technical = false,
}: {
  page: PageCopy;
  technical?: boolean;
}) {
  const related = technical
    ? docs
    : reading.map((path) => ({
        path,
        name: Object.values(pages).find((item) => item.path === path)!.h1,
      }));
  const next =
    related[
      (related.findIndex((item) => item.path === page.path) + 1) %
        related.length
    ];
  return (
    <>
      <section className="article-hero dark">
        <div className="wrap">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href={technical ? "/developers" : "/resources"}>
              {technical ? "Developers" : "Resources"}
            </Link>
          </nav>
          <Headline text={page.h1} />
          <p className="lead">{page.summary}</p>
        </div>
      </section>
      <section className="section paper">
        <div className="wrap article-layout">
          <nav className="article-nav" aria-label="Article contents">
            <ol>
              {page.sections.map((section, i) => (
                <li key={section.heading}>
                  <a href={`#section-${i + 1}`}>{plain(section.heading)}</a>
                </li>
              ))}
            </ol>
          </nav>
          <article className="article-body">
            <p className="article-notice">
              {technical
                ? "Conceptual guidance. Request the current, approved integration contract before implementation."
                : "A practical guide to preparing your payment scope. Availability and terms need confirmation."}
            </p>
            {page.sections.map((section, i) => (
              <section id={`section-${i + 1}`} key={section.heading}>
                <h2>{plain(section.heading)}</h2>
                <p>{section.body}</p>
                {technical && i === 1 && <CopyCode code={conceptualRecord} />}
              </section>
            ))}
            <div className="article-next">
              <ContextLink cta={page.primaryCta} />
              <Link
                className="link-line"
                href={technical ? "/developers" : "/resources"}
              >
                All {technical ? "integration materials" : "resources"}
              </Link>
            </div>
          </article>
        </div>
      </section>
      <Link className="next-read lime" href={next.path}>
        <span className="wrap">
          <span>Read next</span>
          <strong>{next.name}</strong>
        </span>
      </Link>
    </>
  );
}

export function LegalPage({ page, kind }: { page: PageCopy; kind: string }) {
  return (
    <>
      <section className="article-hero dark">
        <div className="wrap">
          <Headline text={page.h1} />
          <p className="lead">{page.summary}</p>
        </div>
      </section>
      <section className="section paper">
        <div className="wrap article-layout">
          <nav className="article-nav" aria-label="Legal information">
            <ul>
              {["privacy", "cookies", "terms"].map((key) => (
                <li key={key}>
                  <Link
                    aria-current={kind === key ? "page" : undefined}
                    href={`/legal/${key}`}
                  >
                    {pages[key].h1.replace(/\.$/, "")}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <article className="article-body">
            <p className="article-notice">
              This implementation preview does not have an approved public legal
              notice. Public enquiry collection remains disabled until the
              responsible entity and processing terms are configured.
            </p>
            {kind === "cookies" ? (
              <>
                <section>
                  <h2>Essential website storage</h2>
                  <dl className="storage-inventory">
                    <div>
                      <dt>volumerail.brief.v1</dt>
                      <dd>
                        Session storage. Market and product IDs, purpose,
                        exploring flags and source route. Expires after 24 hours
                        or when the session ends. No contact fields or free
                        text.
                      </dd>
                    </div>
                    <div>
                      <dt>volumerail.compare.v1</dt>
                      <dd>
                        Session storage. Up to three country IDs for market
                        comparison. Removed when the session ends.
                      </dd>
                    </div>
                    <div>
                      <dt>volumerail.preferences.v1</dt>
                      <dd>
                        Local storage. Manta visibility, motion mode and
                        optional analytics preference. Retained until you change
                        or clear preferences.
                      </dd>
                    </div>
                    <div>
                      <dt>vr_receipt</dt>
                      <dd>
                        Essential, HttpOnly, SameSite cookie after an accepted
                        enquiry. Contains an opaque receipt token, never contact
                        details. Expires after one hour.
                      </dd>
                    </div>
                  </dl>
                </section>
                <section>
                  <h2>Optional preferences</h2>
                  <p>
                    Analytics and marketing are off by default. No analytics
                    provider, session recording or marketing tracker is
                    connected.
                  </p>
                </section>
              </>
            ) : (
              page.sections.map((section) => (
                <section key={section.heading}>
                  <h2>{section.heading}</h2>
                  <p>
                    {section.body.startsWith("Owner-required")
                      ? "The responsible entity must supply and approve this section before public collection is enabled."
                      : section.body}
                  </p>
                </section>
              ))
            )}
            <div className="article-next">
              <Link className="link-line" href="/contact">
                Return to your brief
              </Link>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
