import data from "@/content/market-facts.json";
import type { Spoken } from "./language";

/** Researched facts about each market. Every one of them names its source. */
export interface FactSource {
  publisher: string;
  title: string;
  url: string;
  where: string;
  /** A day, a month or a year, as exact as the document says. */
  published: string | null;
  language: string;
  /** The figure comes from a company about itself, not from a regulator. */
  company: boolean;
  /** When this document was opened last, if later than all the others. */
  checkedOn?: string;
  /** The same for a guide in Spanish, which may point to other parts of it. */
  es?: { publisher: string; title: string; where?: string };
}
export interface MarketFacts {
  figures: { value: string; unit: string; text: string; source: string }[];
  paying: { title: string; text: string; note: string; sources: string[] };
  chart: {
    title: string;
    unit: string;
    rows: { name: string; value: number; shown: string }[];
    note: string;
    sources: string[];
  };
  rules: { title: string; text: string; source: string }[];
  open: { title: string; text: string }[];
}
type Answer = { text: string; source?: string };
export type MarketId = "ghana" | "peru" | "tanzania";

export const checkedOn = data.checkedOn;
export const factSources = data.sources as Record<string, FactSource>;
export const marketFacts = data.markets as Record<MarketId, MarketFacts>;
export const comparison = data.compare as ({ question: string } & Record<
  MarketId,
  Answer
>)[];

/** The day a document was opened last. */
export const checkedDay = (id: string) =>
  factSources[id].checkedOn ?? checkedOn;

/** "on 29 December 2026", or "between 25 and 29 December 2026". */
export function checkedText(ids: string[], locale: Spoken = "en") {
  const days = [...new Set(ids.map(checkedDay))].sort();
  const first = days[0];
  const last = days[days.length - 1];
  const [on, between, and] =
    locale === "es" ? ["el", "entre el", "y el"] : ["on", "between", "and"];
  if (first === last) return `${on} ${dateText(last, locale)}`;
  const sameMonth = first.slice(0, 7) === last.slice(0, 7);
  return `${between} ${sameMonth ? Number(first.slice(8)) : dateText(first, locale)} ${and} ${dateText(last, locale)}`;
}

/** The documents a guide names, in the order of its text. */
export function sourcesOfSections(
  sections: { sources?: string[]; rows?: [string, string, string?][] }[],
) {
  return [
    ...new Set(
      sections.flatMap((section) => [
        ...(section.rows ?? []).flatMap((row) => row[2] ?? []),
        ...(section.sources ?? []),
      ]),
    ),
  ];
}

/** The sources of a page in the order in which its text needs them. */
export function sourcesOf(id: MarketId) {
  const facts = marketFacts[id];
  return [
    ...new Set([
      ...facts.figures.map((item) => item.source),
      ...facts.paying.sources,
      ...facts.chart.sources,
      ...facts.rules.map((item) => item.source),
    ]),
  ];
}
export function sourcesOfComparison() {
  return [
    ...new Set(
      comparison.flatMap((row) =>
        (["ghana", "peru", "tanzania"] as const).flatMap(
          (id) => row[id].source ?? [],
        ),
      ),
    ),
  ];
}

const months = {
  en: "January February March April May June July August September October November December".split(
    " ",
  ),
  // In Peru the ninth month is written without a p.
  es: "enero febrero marzo abril mayo junio julio agosto setiembre octubre noviembre diciembre".split(
    " ",
  ),
};
/** 2026-11-17 → 17 November 2026, 2026-10 → October 2026, 2006 → 2006. */
export function dateText(date: string, locale: Spoken = "en") {
  const [year, month, day] = date.split("-");
  return [day && Number(day), month && months[locale][Number(month) - 1], year]
    .filter(Boolean)
    .join(locale === "es" ? " de " : " ");
}
