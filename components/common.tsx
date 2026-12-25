import Link from "next/link";
import { useId, type ReactNode } from "react";
import { countries, products, routes } from "@/lib/content";
import navigation from "@/content/navigation.json";
import type { CtaContext } from "@/contracts/content-model";
import { reliefs, type MarketId } from "./gl/relief";
import { SelectionMark } from "./icons";
import { LocalTime } from "./local-time";
import { ContextLink, PreferencesButtons } from "./providers";
import { RailArt } from "./rail-art";
import { WideWordmark } from "./wide-wordmark";

export function Signature({ className = "" }: { className?: string }) {
  const id = useId();
  const paint = (part: string) => `url(#${id}-${part})`;
  return (
    <svg
      className={`signature ${className}`}
      viewBox="0 0 900 620"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}-paper`} x2=".95" y2=".85">
          <stop stopColor="#e0ded6" />
          <stop offset=".14" stopColor="#faf9f4" />
          <stop offset=".48" stopColor="#f6f5ee" />
          <stop offset="1" stopColor="#efeee7" />
        </linearGradient>
        <linearGradient id={`${id}-crease`} gradientUnits="userSpaceOnUse" x1="71" y1="300" x2="201" y2="253">
          <stop stopColor="#e1ded4" />
          <stop offset=".16" stopColor="#faf9f4" />
          <stop offset=".58" stopColor="#fffef9" />
          <stop offset=".85" stopColor="#cbc8be" />
          <stop offset="1" stopColor="#f1f0e9" />
        </linearGradient>
        <linearGradient id={`${id}-shadow`} x2="1" y2="0">
          <stop stopColor="#504b3e" stopOpacity=".43" />
          <stop offset="1" stopColor="#575247" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-metal`} x1="0" y1="0" x2=".45" y2="1">
          <stop stopColor="#fbfbf7" /><stop offset=".32" stopColor="#d9dcd4" />
          <stop offset=".54" stopColor="#5c665f" /><stop offset=".76" stopColor="#ebede8" />
          <stop offset="1" stopColor="#87918a" />
        </linearGradient>
        <clipPath id={`${id}-bounds`}><use href={`#${id}-face`} /></clipPath>
      </defs>
      <path
        id={`${id}-face`}
        className="signature-paper"
        d="M90 4H900V620H228L14 260Q0 241 14 210L52 70Q68 20 90 4Z"
        fill={paint("paper")}
      />
      <g clipPath={paint("bounds")}>
        <path d="M90 4C122 1 121 98 142 165L305 620H246L36 262Z" fill={paint("shadow")} />
        <path d="M90 4C100 9 104 31 110 64C125 160 166 319 271 620H209L-8 266L20 57Z" fill={paint("crease")} />
        <path d="M90 4C100 9 104 31 110 64C125 160 166 319 271 620" fill="none" stroke="#fffdf8" strokeOpacity=".8" strokeWidth="1.2" />
      </g>
      <g className="signature-edge">
        <path
          className="signature-lip"
          d="M90 4Q68 20 52 70L14 210Q0 241 14 260L228 620L240 620L26 254Q12 238 26 214L64 74Q80 24 102 4Z"
          fill={paint("crease")}
        />
        <path
          className="signature-edge-line"
          d="M90 4Q68 20 52 70L14 210Q0 241 14 260L228 620"
          fill="none"
          stroke={paint("metal")}
          strokeWidth="3.5"
        />
        <path
          d="M83 10Q62 29 46 72L8 210"
          fill="none"
          stroke="#CDFF00"
          strokeWidth="2"
        />
        <path d="m178 554 41 59" fill="none" stroke="#FF251E" strokeWidth="4" />
      </g>
    </svg>
  );
}
export function Section({
  children,
  light = false,
  className = "",
  id,
}: {
  children: ReactNode;
  light?: boolean;
  className?: string;
  id?: string;
}) {
  return (
    <section
      id={id}
      className={`section ${light ? "paper" : "dark"} ${className}`}
    >
      <div className="wrap">{children}</div>
    </section>
  );
}
export function FAQ({
  items,
  light = true,
}: {
  items: { question: string; answer: string }[];
  light?: boolean;
}) {
  if (!items.length) return null;
  return (
    <Section light={light} className="faq">
      <div className="split">
        <h2>Worth asking.</h2>
        <div>
          {items.map((q) => (
            <details key={q.question}>
              <summary>
                {q.question}
                <SelectionMark />
              </summary>
              <p>{q.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}
export function CTA({
  title = "Let’s map your next move.",
  body = "Tell us where you want to operate and how value needs to move.",
  cta,
}: {
  title?: string;
  body?: string;
  cta?: CtaContext;
}) {
  return (
    <section className="closing dark">
      <div className="wrap">
        <h2>{title}</h2>
        <div className="closing-row">
          <p className="lead">{body}</p>
          <ContextLink
            cta={cta || { label: "Discuss your flow", href: "/contact" }}
          />
        </div>
      </div>
    </section>
  );
}
export function CountryLinks({ flowId }: { flowId?: CtaContext["flowIds"] }) {
  return (
    <div className="rows">
      {countries.map((country) => (
        <div key={country.id}>
          <ContextLink
            className="row-link"
            cta={{
              href: `/markets/${country.id}`,
              label: `${country.name} / ${country.currency}`,
              flowIds: flowId,
            }}
          />
        </div>
      ))}
    </div>
  );
}
export function ProductLinks() {
  return (
    <ul className="product-links">
      {products.map((product) => (
        <li key={product.id}>
          <Link href={`/payments/${product.slug}`}>
            <RailArt flow={product.id} />
            <strong>{product.title}</strong>
            <span>{product.summary}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
export function Footer() {
  return (
    <footer className="site-footer dark">
      <div className="wrap">
        <ul className="footer-clocks">
          {countries.map((country) => (
            <li key={country.id}>
              <Link href={`/markets/${country.id}`}>
                <span>{reliefs[country.id as MarketId].cityName}</span>
                <LocalTime zone={country.timeZone} />
              </Link>
            </li>
          ))}
        </ul>
        <div className="footer-columns">
          <p className="footer-brand">
            Pay-ins, payouts and settlement. Built around local markets.
          </p>
          {navigation.footerGroups.map((group) => (
            <div key={group.label}>
              <h2>{group.label}</h2>
              <ul>
                {group.items.map((path) => (
                  <li key={path}>
                    <Link href={path}>
                      {routes.find((r) => r.path === path)?.title || path}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} VolumeRail</span>
          <span>
            Market availability and terms are confirmed for your business.
          </span>
          <div className="footer-settings">
            <PreferencesButtons />
          </div>
        </div>
      </div>
      <WideWordmark />
    </footer>
  );
}
