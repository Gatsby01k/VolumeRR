import type { Metadata } from "next";
import Link from "next/link";
import { PrintBrief } from "@/components/print-brief";
import { ContextLink } from "@/components/providers";
import { countries, products, industries } from "@/lib/registry";
import { readSheetScope } from "@/lib/domain/brief-sheet";
import { enquiryConfig } from "@/lib/server/config";

export const metadata: Metadata = {
  title: { absolute: "Your brief as a sheet | VolumeRail" },
  robots: { index: false, follow: false },
};

export default async function BriefSheet({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const scope = readSheetScope(await searchParams);
  const markets = countries.filter((c) => scope.marketIds.includes(c.id));
  const flows = products.filter((p) => scope.flowIds.includes(p.id));
  const industry = industries.find((i) => i.id === scope.industryId);
  const hasSelection = markets.length > 0 || flows.length > 0;
  return (
    <section className="sheet-desk dark">
      <div className="scope-sheet paper">
        <div className="sheet-mast">
          <img
            src="/brand/wordmark-paper.svg"
            width="190"
            height="30"
            alt="VolumeRail"
          />
          <span>For discussion</span>
        </div>
        <h1>What we need.</h1>
        {industry && <p className="sheet-industry">{industry.title}</p>}
        <div className="sheet-row">
          <h2>Country</h2>
          {markets.length ? (
            <ul className="sheet-markets">
              {markets.map((country) => (
                <li key={country.id}>
                  <img
                    src={`/stills/${country.id}-s.webp`}
                    width="480"
                    height="420"
                    alt=""
                  />
                  <strong>{country.name}</strong>
                  <span>{country.currency}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>Not chosen yet</p>
          )}
        </div>
        <div className="sheet-row">
          <h2>Payments</h2>
          {flows.length ? (
            <ul>
              {flows.map((product) => (
                <li key={product.id}>
                  <strong>{product.title}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p>Not chosen yet</p>
          )}
        </div>
        {flows.length > 0 && (
          <div className="sheet-row sheet-questions">
            <h2>Questions to prepare</h2>
            <ul>
              {flows.map((product) => (
                <li key={product.id}>{product.setupQuestions[0]}</li>
              ))}
            </ul>
          </div>
        )}
        <p className="sheet-note">
          This sheet is a basis for a conversation, not an offer. No route is
          live yet, and a licensed processor decides whom it accepts.
        </p>
      </div>
      <div className="sheet-tools">
        {hasSelection ? (
          <>
            <PrintBrief />
            <ContextLink
              className="link-line"
              cta={{
                ...scope,
                href: "/contact",
                label: enquiryConfig().enabled ? "Send it to us" : "Change it",
                ...(industry?.id === "igaming" && {
                  purpose: "merchant" as const,
                }),
              }}
            />
          </>
        ) : (
          <Link className="button" href="/markets">
            Choose a country
          </Link>
        )}
      </div>
    </section>
  );
}
