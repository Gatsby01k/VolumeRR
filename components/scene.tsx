import Link from "next/link";
import type { ReactNode } from "react";
import type { CtaContext } from "@/contracts/content-model";
import { stillAir, type StillName } from "@/lib/stills";
import { SelectionMark } from "./icons";
import { Manta } from "./live-manta";
import { TalkLink } from "./talk/link";
import { Still } from "./still";

/** A rendered picture of the rail, from edge to edge of the page. */
export function WideStill({
  name,
  lazy = false,
}: {
  name: StillName;
  lazy?: boolean;
}) {
  return (
    <div
      className="scene-still"
      data-still={name}
      style={{ "--air": stillAir[name] } as React.CSSProperties}
    >
      {/* A phone takes the small file, however fine its screen is. */}
      <Still
        file={`${name}-wide`}
        set={[
          [`${name}-wide-s`, 1200],
          [`${name}-wide`, 2400],
        ]}
        when={[["(max-width: 599px)", `${name}-wide-s`]]}
        sizes="(max-width: 899px) 190vw, 100vw"
        width="2400"
        height="1000"
        decoding="async"
        loading={lazy ? "lazy" : "eager"}
        fetchPriority={lazy ? "auto" : "high"}
      />
    </div>
  );
}

/** Thirteen letters in a row leave the screen of a small phone at full size. */
const isLong = (title: ReactNode) =>
  typeof title === "string" && /\p{L}{13}/u.test(title);

/** First screen of an inner page: words above, one stretch of rail below. */
export function Scene({
  surface,
  still,
  crumbs = [],
  crumbsName = "Breadcrumb",
  title,
  lead,
  cta,
  children,
}: {
  surface: "paper" | "dark" | "lime";
  still?: StillName;
  crumbs?: { label: string; href: string }[];
  crumbsName?: string;
  title: ReactNode;
  lead: ReactNode;
  cta?: CtaContext;
  children?: ReactNode;
}) {
  return (
    <section className={`scene ${surface}`} data-has-still={Boolean(still)}>
      <div className="wrap">
        {crumbs.length > 0 && (
          <nav className="breadcrumbs" aria-label={crumbsName}>
            {crumbs.map((crumb) => (
              <Link href={crumb.href} key={crumb.href}>
                {crumb.label}
              </Link>
            ))}
          </nav>
        )}
        <div className="scene-head">
          <h1 data-long={isLong(title)}>{title}</h1>
          <div className="scene-lead">
            <p className="lead">{lead}</p>
            {cta && <TalkLink cta={cta} />}
            {children}
          </div>
        </div>
      </div>
      {still && <WideStill name={still} />}
    </section>
  );
}

export function Band({
  surface = "dark",
  className = "",
  id,
  children,
}: {
  surface?: "paper" | "dark" | "lime";
  className?: string;
  id?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={`band ${surface} ${className}`}>
      <div className="wrap">{children}</div>
    </section>
  );
}

/** Heading on the left, its explanation on the right. */
export function BandHead({
  title,
  children,
}: {
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="band-head">
      <h2>{title}</h2>
      {children && <div className="lead">{children}</div>}
    </header>
  );
}

export type Step = {
  title: string;
  text: string;
  who?: string;
  /** A small picture that stands on the rail at this station. */
  picture?: string;
};

/** The way a payment goes, as stations on one rail. */
export function Steps({ steps }: { steps: Step[] }) {
  return (
    <ol
      className="steps"
      data-pictures={steps.some((step) => step.picture)}
      style={{ "--n": steps.length } as React.CSSProperties}
    >
      {steps.map((step, i) => (
        <li key={step.title}>
          <span className="steps-puck num" aria-hidden="true">
            {i + 1}
          </span>
          {step.picture && (
            <Still
              className="steps-picture"
              file={step.picture}
              width="480"
              height="420"
              loading="lazy"
            />
          )}
          <h3>{step.title}</h3>
          <p>{step.text}</p>
          {step.who && <p className="steps-who">{step.who}</p>}
        </li>
      ))}
    </ol>
  );
}

export type Outcome = {
  lamp: "good" | "bad" | "open" | "off";
  name: string;
  means: string;
  todo: string;
};

/** What can come back, and what to do about it. */
export function Outcomes({
  caption,
  rows,
  heads = ["You see", "It means", "What to do"],
}: {
  caption: string;
  rows: Outcome[];
  heads?: [string, string, string];
}) {
  return (
    <table className="outcomes">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          {heads.map((head) => (
            <th key={head} scope="col">
              {head}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.name}>
            <th scope="row">
              <span className="status" data-lamp={row.lamp}>
                {row.name}
              </span>
            </th>
            <td>{row.means}</td>
            <td data-head={heads[2]}>{row.todo}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export type Tile = { title: string; text: ReactNode; href?: string };

export function Tiles({
  tiles,
  wide = false,
}: {
  tiles: Tile[];
  wide?: boolean;
}) {
  return (
    <ul className="tiles" data-wide={wide} data-count={tiles.length}>
      {tiles.map((tile) => (
        <li key={tile.title}>
          <h3>
            {tile.href ? (
              <Link href={tile.href}>{tile.title}</Link>
            ) : (
              tile.title
            )}
          </h3>
          <p>{tile.text}</p>
        </li>
      ))}
    </ul>
  );
}

export function Questions({
  title = "Straight answers.",
  items,
  surface = "paper",
}: {
  title?: string;
  items: { question: string; answer: ReactNode }[];
  surface?: "paper" | "dark" | "lime";
}) {
  if (!items.length) return null;
  return (
    <Band surface={surface} className="questions-band">
      <div className="band-split">
        <h2>{title}</h2>
        <div>
          {items.map((item) => (
            <details key={item.question}>
              <summary>
                {item.question}
                <SelectionMark />
              </summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </Band>
  );
}

/** The last block of a page: the rail ends at the next step. */
export function Ending({
  title,
  text,
  cta = { label: "Say hello", href: "/contact" },
  more,
}: {
  title: string;
  text?: string;
  cta?: CtaContext;
  more?: { label: string; href: string };
}) {
  return (
    <section className="ending dark">
      <WideStill name="end" lazy />
      <Manta className="ending-manta" slot="ending" />
      <div className="wrap">
        <h2 data-long={isLong(title)}>{title}</h2>
        {text && <p className="lead">{text}</p>}
        <div className="ending-actions">
          <TalkLink cta={cta} />
          {more && (
            <Link className="link-line" href={more.href}>
              {more.label}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
