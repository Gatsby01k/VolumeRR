"use client";

import Link from "next/link";
import { briefSheetHref } from "@/lib/domain/brief-sheet";
import { countries, industries, products } from "@/lib/registry";
import { useBrief } from "./providers";

/** The choices so far, each with a way back to its question. */
export function BriefSummary({ onEdit }: { onEdit: (step: number) => void }) {
  const { brief } = useBrief();
  const industry = industries.find((item) => item.id === brief.industryId);
  const names = (list: { id: string; name: string }[], ids: string[]) =>
    ids.map((id) => list.find((item) => item.id === id)?.name).join(", ");
  const rows: { label: string; value: string; step: number }[] = [
    {
      label: "Country",
      step: 0,
      value: names(countries, brief.marketIds) || "Not chosen yet",
    },
    {
      label: "Payments",
      step: 1,
      value:
        names(
          products.map((product) => ({ id: product.id, name: product.title })),
          brief.flowIds,
        ) || "Not chosen yet",
    },
    ...(industry
      ? [{ label: "Business", value: industry.title, step: 2 }]
      : []),
  ];
  const canOpen = brief.purpose === "merchant";
  return (
    <div className="brief-summary">
      <dl className="pairs">
        {rows.map((row) => (
          <div key={row.label}>
            <dt>{row.label}</dt>
            <dd>
              {row.value}
              {(canOpen || row.step === 0) && (
                <button
                  type="button"
                  className="text-button small"
                  onClick={() => onEdit(row.step)}
                >
                  Change
                  <span className="sr-only"> {row.label.toLowerCase()}</span>
                </button>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {(brief.marketIds.length > 0 || brief.flowIds.length > 0) && (
        <Link
          className="link-line"
          href={briefSheetHref(brief)}
          target="_blank"
          rel="noopener"
        >
          Open it as a sheet to print
          <span className="sr-only"> in a new tab</span>
        </Link>
      )}
    </div>
  );
}
