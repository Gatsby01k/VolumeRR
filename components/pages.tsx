import {
  countries,
  pages,
  products,
  regions,
  type PageCopy,
} from "@/lib/content";
import { CTA, Section } from "./common";
import { Headline } from "./headline";
import { HomePage } from "./home";
import { MarketDirectory } from "./markets";
import { MethodCatalogue } from "./method-catalogue";
import { ArticlePage, LegalPage } from "./views/article";
import { CountryPage } from "./views/country";
import { DevelopersPage } from "./views/developers";
import { ResourcesPage, SupportPage } from "./views/directory";
import { DigitalPage, GamingPage, IndustriesPage } from "./views/industries";
import { CompanyPage, PartnersPage, TrustPage } from "./views/institution";
import { NotFoundPage } from "./views/not-found";
import { PaymentsPage } from "./views/payments";
import { ProductPage } from "./views/product";

export { NotFoundPage };

const articles = [
  "guide",
  "lifecycle",
  "webhooks",
  "reconciliation",
  "guide_methods",
  "guide_flows",
  "guide_settlement",
];

function MethodsPage({ page }: { page: PageCopy }) {
  return (
    <>
      <section className="plain-hero dark">
        <div className="wrap">
          <Headline text={page.h1} />
          <p className="lead">{page.summary}</p>
        </div>
      </section>
      <Section light>
        <MethodCatalogue />
      </Section>
      <CTA title="Start with the market. Keep the context." />
    </>
  );
}

export function RoutePage({ id }: { id: string }) {
  const page = pages[id];
  const product = products.find((p) => `/payments/${p.slug}` === page.path);
  if (product) return <ProductPage page={page} product={product} />;
  const country = countries.find((c) => c.id === id);
  if (country) return <CountryPage page={page} country={country} />;
  if (id === "markets" || regions.some((r) => r.id === id))
    return (
      <>
        <MarketDirectory page={page} preset={id === "markets" ? "" : id} />
        <CTA title="Bring your next market." />
      </>
    );
  if (articles.includes(id))
    return (
      <ArticlePage
        page={page}
        technical={page.path.startsWith("/developers")}
      />
    );
  switch (id) {
    case "home":
      return <HomePage />;
    case "developers":
      return <DevelopersPage />;
    case "payments":
      return <PaymentsPage page={page} />;
    case "methods":
      return <MethodsPage page={page} />;
    case "industries":
      return <IndustriesPage page={page} />;
    case "digital":
      return <DigitalPage page={page} />;
    case "igaming":
      return <GamingPage page={page} />;
    case "resources":
      return <ResourcesPage page={page} />;
    case "support":
      return <SupportPage page={page} />;
    case "partners":
      return <PartnersPage page={page} />;
    case "company":
      return <CompanyPage page={page} />;
    case "trust":
      return <TrustPage page={page} />;
    case "privacy":
    case "cookies":
    case "terms":
      return <LegalPage page={page} kind={id} />;
    default:
      return <NotFoundPage />;
  }
}
