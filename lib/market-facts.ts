import data from "@/content/market-facts.json";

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

const months =
  "January February March April May June July August September October November December".split(
    " ",
  );
/** 2026-11-17 → 17 November 2026, 2026-10 → October 2026, 2006 → 2006. */
export function dateText(date: string) {
  const [year, month, day] = date.split("-");
  return [day && Number(day), month && months[Number(month) - 1], year]
    .filter(Boolean)
    .join(" ");
}
