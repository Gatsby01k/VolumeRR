"use client";
import Link from "next/link";
import { useBrief } from "./providers";
import { countries, industries, products } from "@/lib/registry";
import { SelectionMark } from "./icons";
import { briefSheetHref } from "@/lib/domain/brief-sheet";

export function BriefSummary({
  editing = false,
  onEdit,
}: {
  editing?: boolean;
  onEdit?: (step: number) => void;
}) {
  const { brief } = useBrief();
  const industry = industries.find((item) => item.id === brief.industryId);
  const rows: { label: string; value: string; step?: number }[] = [
    ...(industry ? [{ label: "Industry", value: industry.title }] : []),
    {
      label: "Purpose",
      value: brief.purpose[0].toUpperCase() + brief.purpose.slice(1),
    },
    {
      label: "Markets",
      step: 0,
      value:
        (brief.marketIds
          .map((id) => countries.find((c) => c.id === id)?.name)
          .join(", ") ||
          (brief.marketExploring ? "Not sure yet" : "To discuss")) +
        (brief.marketIds.length > 0 && brief.marketExploring
          ? " · Also exploring"
          : ""),
    },
    {
      label: "Products",
      step: 1,
      value:
        brief.flowIds
          .map((id) => products.find((p) => p.id === id)?.title)
          .join(", ") ||
        (brief.flowExploring ? "Still exploring" : "To discuss"),
    },
    {
      label: "Settlement",
      value:
        brief.settlementPreference === "bank"
          ? "Local-currency bank account"
          : brief.settlementPreference === "other"
            ? "Other"
            : "To discuss",
    },
  ];
  return (
    <div className="brief-summary">
      <dl className="data-list">
        {rows.map((row) => (
          <div key={row.label}>
            <dt>{row.label}</dt>
            <dd>
              {row.value}
              {editing && row.step !== undefined && (
                <button
                  type="button"
                  className="text-button small"
                  onClick={() => onEdit?.(row.step!)}
                >
                  Edit
                  <span className="sr-only"> {row.label.toLowerCase()}</span>
                </button>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <div className="actions">
        {!editing && (
          <Link className="button" href="/contact">
            Review brief
          </Link>
        )}
        {(brief.marketIds.length > 0 || brief.flowIds.length > 0) && (
          <Link
            className="link-line"
            href={briefSheetHref(brief)}
            target={editing ? "_blank" : undefined}
            rel={editing ? "noopener" : undefined}
          >
            Open brief sheet
            {editing && <span className="sr-only"> in a new tab</span>}
          </Link>
        )}
      </div>
    </div>
  );
}
export function FlowPicker({ countryId }: { countryId?: string }) {
  const { brief, update, toggleFlow } = useBrief();
  return (
    <div className="flow-picker">
      {products.map((p) => (
        <label key={p.id}>
          <input
            type="checkbox"
            checked={brief.flowIds.includes(p.id)}
            onChange={() => {
              if (countryId && !brief.marketIds.includes(countryId))
                update({ marketIds: [...brief.marketIds, countryId] });
              toggleFlow(p.id);
            }}
          />
          <strong>{p.title}</strong>
          <span>{p.summary}</span>
        </label>
      ))}
    </div>
  );
}
export function BriefChoices() {
  const { brief, toggleMarket, toggleFlow } = useBrief();
  return (
    <div className="brief-choices">
      <fieldset>
        <legend>Markets</legend>
        <div className="choice-chips">
          {countries.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={brief.marketIds.includes(c.id)}
              className="chip"
              onClick={() => toggleMarket(c.id)}
            >
              {c.name}
              <SelectionMark selected={brief.marketIds.includes(c.id)} />
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Products</legend>
        <div className="choice-chips">
          {products.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={brief.flowIds.includes(p.id)}
              className="chip"
              onClick={() => toggleFlow(p.id)}
            >
              {p.title}
              <SelectionMark selected={brief.flowIds.includes(p.id)} />
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
