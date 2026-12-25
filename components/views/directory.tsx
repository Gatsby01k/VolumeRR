import Link from "next/link";
import type { PageCopy } from "@/lib/content";
import { CTA, FAQ } from "../common";
import { Headline } from "../headline";
import { docs } from "./developers";

const guides = [
  "/resources/local-payment-methods",
  "/resources/pay-ins-vs-payouts",
  "/resources/settlement-readiness",
];
const routes = [
  "/contact?purpose=merchant",
  "/contact?purpose=technical",
  "/contact?purpose=support",
];

function BigIndex({
  items,
}: {
  items: { href: string; title: string; body: string }[];
}) {
  return (
    <ul className="big-index">
      {items.map((item) => (
        <li key={item.href}>
          <Link href={item.href}>
            <h2>{item.title}</h2>
            <p>{item.body}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ResourcesPage({ page }: { page: PageCopy }) {
  return (
    <>
      <section className="index-page paper">
        <div className="wrap">
          <Headline text={page.h1} />
          <p className="lead">{page.summary}</p>
          <BigIndex
            items={page.sections.map((section, i) => ({
              href: guides[i],
              title: section.heading,
              body: section.body,
            }))}
          />
        </div>
      </section>
      <section className="section lime">
        <div className="wrap split">
          <h2>For the team that builds it.</h2>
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
      </section>
      <CTA />
    </>
  );
}

export function SupportPage({ page }: { page: PageCopy }) {
  return (
    <>
      <section className="index-page paper">
        <div className="wrap">
          <Headline text={page.h1} />
          <p className="lead">{page.summary}</p>
          <BigIndex
            items={page.sections.map((section, i) => ({
              href: routes[i],
              title: section.heading,
              body: section.body,
            }))}
          />
        </div>
      </section>
      <FAQ items={page.faq} />
    </>
  );
}
