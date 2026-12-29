import Link from "next/link";
import type { ReactNode } from "react";
import { pages, type PageCopy, type PageSection } from "@/lib/content";
import { dateText, sourcesOfSections } from "@/lib/market-facts";
import type { StillName } from "@/lib/stills";
import { CopyCode } from "../copy-code";
import { LifeMap } from "../parts/life-map";
import { Cite, Sources } from "../parts/sources";
import { ContextLink } from "../providers";
import { Band, BandHead, Questions, Scene } from "../scene";
import { docs } from "./developers";
import { guides } from "./directory";

const stills: Record<string, StillName> = {
  "/developers/integration-guide": "gates",
  "/developers/payment-lifecycle": "loop",
  "/developers/webhooks": "signal",
  "/developers/reconciliation": "pair",
  "/resources/local-payment-methods": "handset",
  "/resources/pay-ins-vs-payouts": "payouts",
  "/resources/settlement-readiness": "settlement",
  "/resources/licensed-payment-providers-ghana": "gates",
  "/resources/betting-payments-ghana": "payins",
  "/resources/mobile-money-reconciliation": "pair",
};
const grounds: Record<string, "paper" | "dark" | "lime"> = {
  "/developers/integration-guide": "lime",
  "/developers/reconciliation": "paper",
  "/resources/settlement-readiness": "lime",
  "/resources/betting-payments-ghana": "lime",
};
const slug = (i: number) => `section-${i + 1}`;

/**
 * A table inside a text. With more than two columns every line becomes a small
 * card on a phone, and `data-head` names its parts there.
 */
function Grid({ caption, heads, rows }: NonNullable<PageSection["table"]>) {
  const sums = heads.map((_, i) =>
    rows.every((row) => /^[−\d.,]+$/.test(row[i])),
  );
  return (
    <table className="reading-table" data-columns={heads.length}>
      <caption>{caption}</caption>
      <thead>
        <tr>
          {heads.map((head, i) => (
            <th key={head} scope="col" data-sums={sums[i]}>
              {head}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, ...cells]) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            {cells.map((cell, i) => (
              <td
                key={heads[i + 1]}
                data-head={heads[i + 1]}
                data-sums={sums[i + 1]}
              >
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ArticleSection({
  section,
  id,
  among = [],
}: {
  section: PageSection;
  id: string;
  /** All documents of the page: a citation shows its number among them. */
  among?: string[];
}) {
  return (
    <section id={id}>
      <h2>{section.heading}</h2>
      <p>
        {section.body}
        {section.sources && <Cite of={section.sources} among={among} />}
      </p>
      {section.table && <Grid {...section.table} />}
      {section.steps && (
        <ol className="numbered">
          {section.steps.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      )}
      {section.list && (
        <ul className="ticks">
          {section.list.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
      {section.rows && (
        <dl className="pairs">
          {section.rows.map(([name, value, source]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>
                {value}
                {source && <Cite of={source} among={among} />}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {section.code && <CopyCode code={section.code} />}
      {section.more && (
        <p className="reading-more">
          <Link className="link-line" href={section.more.href}>
            {section.more.label}
          </Link>
        </p>
      )}
    </section>
  );
}

/** Contents on the left, reading on the right, the next page below. */
export function Reading({
  page,
  note,
  children,
}: {
  page: PageCopy;
  note?: string;
  children?: ReactNode;
}) {
  const documents = sourcesOfSections(page.sections);
  return (
    <Band surface="paper" className="reading">
      <nav className="reading-nav" aria-label="On this page">
        <ol>
          {page.sections.map((section, i) => (
            <li key={section.heading}>
              <a href={`#${slug(i)}`}>{section.heading}</a>
            </li>
          ))}
        </ol>
        {page.updatedOn && (
          <p className="reading-date">
            Updated on{" "}
            <time dateTime={page.updatedOn}>{dateText(page.updatedOn)}</time>
          </p>
        )}
      </nav>
      <article className="reading-body">
        {note && <p className="reading-note">{note}</p>}
        {page.sections.map((section, i) => (
          <ArticleSection
            section={section}
            id={slug(i)}
            among={documents}
            key={section.heading}
          />
        ))}
        {children}
      </article>
    </Band>
  );
}

export function NextRead({ href, name }: { href: string; name: string }) {
  return (
    <Link className="next-read lime" href={href}>
      <span className="wrap">
        <span>Read next</span>
        <strong>{name}</strong>
      </span>
    </Link>
  );
}

export function ArticlePage({ page }: { page: PageCopy }) {
  const technical = page.path.startsWith("/developers");
  const documents = sourcesOfSections(page.sections);
  const shelf = technical
    ? docs.map((doc) => ({ href: doc.path, name: doc.name }))
    : guides.map((guide) => ({ href: guide.href, name: guide.title }));
  const next =
    shelf[
      (shelf.findIndex((item) => item.href === page.path) + 1) % shelf.length
    ];
  return (
    <>
      <Scene
        surface={grounds[page.path] ?? "dark"}
        still={stills[page.path]}
        crumbs={[
          technical
            ? { label: "Developers", href: "/developers" }
            : { label: "Guides", href: "/resources" },
        ]}
        title={page.h1}
        lead={page.summary}
      />
      {page.path === "/developers/payment-lifecycle" && (
        <Band surface="paper" className="life-band">
          <BandHead title="Choose a state.">
            <p>The lit lines show what it may become.</p>
          </BandHead>
          <LifeMap />
        </Band>
      )}
      <Reading
        page={page}
        note={
          technical
            ? "A design preview. The API is not published yet, so names and fields may still change."
            : documents.length
              ? "In plain words. This is not legal or tax advice."
              : undefined
        }
      >
        <div className="reading-end">
          <ContextLink cta={page.primaryCta} />
        </div>
      </Reading>
      <Questions surface="dark" items={page.faq} />
      {documents.length > 0 && <Sources ids={documents} />}
      <NextRead {...next} />
    </>
  );
}

export function LegalPage({ page, kind }: { page: PageCopy; kind: string }) {
  return (
    <>
      <Scene surface="dark" title={page.h1} lead={page.summary} />
      <Band surface="paper" className="reading">
        <nav className="reading-nav" aria-label="Legal information">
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
        <article className="reading-body">
          <p className="reading-note">
            This text is not final. The company responsible for this site has
            not approved a public legal notice yet, and the contact form stays
            closed to the public until it has.
          </p>
          {kind === "cookies" ? (
            <>
              <section>
                <h2>What the site stores</h2>
                <dl className="pairs">
                  <div>
                    <dt>volumerail.brief.v1</dt>
                    <dd>
                      Session storage. The markets and products you chose, the
                      reason for your message and the page you came from. It is
                      removed after 24 hours or when the session ends. No
                      contact details and no free text.
                    </dd>
                  </div>
                  <div>
                    <dt>volumerail.preferences.v1</dt>
                    <dd>
                      Local storage. Whether Manta is shown, how much moves and
                      your choice about analytics. It stays until you change or
                      clear it.
                    </dd>
                  </div>
                  <div>
                    <dt>vr_receipt</dt>
                    <dd>
                      An essential cookie, set after your message was received.
                      It holds a random token, never contact details, and ends
                      after one hour. Scripts cannot read it.
                    </dd>
                  </div>
                </dl>
              </section>
              <section>
                <h2>What it does not do</h2>
                <p>
                  Analytics and marketing are off. No analytics provider,
                  session recording or marketing tracker is connected. The
                  simulations run in your browser and send nothing.
                </p>
              </section>
            </>
          ) : (
            page.sections.map((section) => (
              <section key={section.heading}>
                <h2>{section.heading}</h2>
                <p>
                  {section.body.startsWith("Owner-required")
                    ? "The responsible company has to supply and approve this part before the form opens to the public."
                    : section.body}
                </p>
              </section>
            ))
          )}
        </article>
      </Band>
    </>
  );
}
