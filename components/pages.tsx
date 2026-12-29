import type { ReactNode } from "react";
import { countries, pages, products, type PageCopy } from "@/lib/content";
import { HomePage } from "./home";
import { ArticlePage, LegalPage } from "./views/article";
import { CountryPage } from "./views/country";
import { DevelopersPage } from "./views/developers";
import {
  CostPage,
  ResourcesPage,
  StartPage,
  SupportPage,
} from "./views/directory";
import { DigitalPage, GamingPage, IndustriesPage } from "./views/industries";
import { CompanyPage, PartnersPage, TrustPage } from "./views/institution";
import { ComparePage, MarketsPage } from "./views/markets";
import { MethodsPage } from "./views/methods";
import { NotFoundPage } from "./views/not-found";
import {
  PayInsPage,
  PaymentsPage,
  PayoutsPage,
  SettlementPage,
  WrongPage,
} from "./views/payments";

export { NotFoundPage };

type View = (props: { page: PageCopy }) => ReactNode;
const product = (id: string) => products.find((item) => item.id === id)!;

const views: Record<string, View> = {
  home: HomePage,
  payments: PaymentsPage,
  pay_ins: ({ page }) => <PayInsPage page={page} product={product("pay_in")} />,
  payouts: ({ page }) => (
    <PayoutsPage page={page} product={product("payout")} />
  ),
  settlement: ({ page }) => (
    <SettlementPage page={page} product={product("settlement")} />
  ),
  when_wrong: WrongPage,
  methods: MethodsPage,
  markets: MarketsPage,
  compare: ComparePage,
  industries: IndustriesPage,
  igaming: GamingPage,
  digital: DigitalPage,
  developers: DevelopersPage,
  guide: ArticlePage,
  lifecycle: ArticlePage,
  webhooks: ArticlePage,
  reconciliation: ArticlePage,
  resources: ResourcesPage,
  guide_cost: CostPage,
  guide_start: StartPage,
  guide_methods: ArticlePage,
  guide_flows: ArticlePage,
  guide_settlement: ArticlePage,
  guide_licence: ArticlePage,
  guide_betting: ArticlePage,
  guide_betting_peru: ArticlePage,
  guide_match: ArticlePage,
  partners: PartnersPage,
  company: CompanyPage,
  trust: TrustPage,
  support: SupportPage,
  privacy: ({ page }) => <LegalPage page={page} kind="privacy" />,
  cookies: ({ page }) => <LegalPage page={page} kind="cookies" />,
  terms: ({ page }) => <LegalPage page={page} kind="terms" />,
};

export function RoutePage({ id }: { id: string }) {
  const page = pages[id];
  const country = countries.find((item) => item.id === id);
  if (country) return <CountryPage page={page} country={country} />;
  const View = views[id];
  return View ? <View page={page} /> : <NotFoundPage />;
}
