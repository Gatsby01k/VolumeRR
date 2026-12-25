import type { Metadata } from "next";
import Link from "next/link";
import { PrintBrief } from "@/components/print-brief";
import { ContextLink } from "@/components/providers";
import { FlatPortrait } from "@/components/flat-portrait";
import type { MarketId } from "@/components/gl/relief";
import { countries, products, industries } from "@/lib/registry";
import { readSheetScope } from "@/lib/domain/brief-sheet";

export const metadata: Metadata = {
  title: { absolute: "Payment brief sheet | VolumeRail" },
  robots: { index: false, follow: false },
};

export default async function BriefSheet({ searchParams }: {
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
            src="/brand/wordmark-paper.webp"
            width="190"
            height="31"
            alt="VolumeRail"
          />
          <span>Operating scope</span>
        </div>
        <h1>Payment brief.</h1>
        {industry && <p className="sheet-industry">{industry.title}</p>}
        <div className="sheet-row">
          <h2>Markets</h2>
          {markets.length ? (
            <ul className="sheet-markets">
              {markets.map((country) => (
                <li key={country.id}>
                  <FlatPortrait market={country.id as MarketId} pitch={34} />
                  <strong>{country.name}</strong>
                  <span>{country.currency}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>To discuss</p>
          )}
        </div>
        <div className="sheet-row">
          <h2>Products</h2>
          {flows.length ? (
            <ul>
              {flows.map((product) => (
                <li key={product.id}>
                  <strong>{product.title}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p>To discuss</p>
          )}
        </div>
        {flows.length > 0 && (
          <div className="sheet-row sheet-questions">
            <h2>Setup questions</h2>
            <ul>
              {flows.map((product) => (
                <li key={product.id}>{product.setupQuestions[0]}</li>
              ))}
            </ul>
          </div>
        )}
        <p className="sheet-note">
          For discussion. Eligibility, availability and commercial terms are
          confirmed for the business and jurisdictions involved.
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
                label: "Add to enquiry",
                ...(industry?.id === "igaming" && {
                  purpose: "merchant" as const,
                }),
              }}
            />
          </>
        ) : (
          <Link className="button" href="/markets">
            Choose markets
          </Link>
        )}
      </div>
    </section>
  );
}
