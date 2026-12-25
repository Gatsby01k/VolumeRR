import type { BriefContext, FlowId } from "@/contracts/content-model";
import { countries, industries, products } from "@/lib/registry";

type SheetScope = Pick<BriefContext, "marketIds" | "flowIds" | "industryId">;
type SheetQuery = Record<string, string | string[] | undefined>;

// The portable scope is limited to catalogue IDs. The enquiry draft never enters a URL.
export function readSheetScope(query: SheetQuery): SheetScope {
  const list = (value: SheetQuery[string]) =>
    new Set((Array.isArray(value) ? value : [value ?? ""]).flatMap((v) => v.split(",")));
  const markets = list(query.markets);
  const flows = list(query.flows);
  return {
    marketIds: countries.filter((c) => markets.has(c.id)).map((c) => c.id),
    flowIds: products.filter((p) => flows.has(p.id)).map((p) => p.id),
    industryId: industries.find((i) => i.id === query.industry)?.id,
  };
}

export function briefSheetHref(scope: { marketIds: string[]; flowIds: FlowId[]; industryId?: string }) {
  const clean = readSheetScope({ markets: scope.marketIds, flows: scope.flowIds, industry: scope.industryId });
  const params = new URLSearchParams();
  if (clean.marketIds.length) params.set("markets", clean.marketIds.join(","));
  if (clean.flowIds.length) params.set("flows", clean.flowIds.join(","));
  if (clean.industryId) params.set("industry", clean.industryId);
  return params.size ? `/brief/sheet?${params}` : "/brief/sheet";
}
