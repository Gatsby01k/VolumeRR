import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The state after the owner opens the site. It is read when the modules load,
// so it is set first and they are loaded after it. The closed state is checked
// in tests/link-cards.test.ts.
process.env.NEXT_PUBLIC_RELEASE_MODE = "published";
const load = async () => ({
  ...(await import("../lib/content")),
  ...(await import("../lib/channels")),
  ...(await import("../lib/page-metadata")),
  ...(await import("../lib/structured-data")),
  ...(await import("../lib/language")),
  ...(await import("../lib/site-url")),
  robots: (await import("../app/robots")).default,
  sitemap: (await import("../app/sitemap")).default,
});

test("After the opening only the pages meant for search are listed", async () => {
  const { sitemap, siteUrl, routes, pages, channels, metadataFor } =
    await load();
  const listed = sitemap().map((entry) => entry.url.slice(siteUrl.length));
  const meant = routes.filter(
    (route) =>
      route.readiness !== "reserved" &&
      route.indexing === "index" &&
      !route.ownerGates.length &&
      // The contact page, once it has an address of ours on it.
      (channels.length || !route.requiredConnections.length),
  );
  assert.deepEqual(
    listed,
    meant.map((route) => (route.path === "/" ? "" : route.path)),
  );
  assert.equal(listed.length, channels.length ? 30 : 29);
  assert.equal(listed.includes("/contact"), channels.length > 0);
  for (const route of routes.filter((r) => r.readiness !== "reserved"))
    assert.deepEqual(
      metadataFor(route.path).robots,
      { index: meant.includes(route), follow: true },
      route.path,
    );
  // A date stands only where the page shows one, too.
  for (const { url, lastModified } of sitemap()) {
    const path = url.slice(siteUrl.length) || "/";
    const page = Object.values(pages).find((item) => item.path === path)!;
    assert.equal(lastModified, page.updatedOn, path);
  }
});

test("A page that asks to stay out of search may be opened to read that", async () => {
  const { robots, siteUrl } = await load();
  const { rules, sitemap } = robots();
  const all = [rules].flat().find((rule) => rule.userAgent === "*")!;
  assert.equal(all.allow, "/");
  assert.equal(all.disallow, undefined);
  assert.equal(sitemap, `${siteUrl}/sitemap.xml`);
});

test("Every page describes itself, and claims nothing that it does not say", async () => {
  const { structuredData, routes, pages, siteUrl, pageForPath } = await load();
  for (const route of routes.filter((r) => r.readiness !== "reserved")) {
    const data = structuredData(route.path)!;
    const text = JSON.stringify(data);
    const kinds = data["@graph"].map(
      (item) => (item as Record<string, unknown>)["@type"],
    );
    if (route.id === "home")
      assert.deepEqual(kinds, ["Organization", "WebSite"]);
    else {
      assert.equal(kinds[0], "BreadcrumbList", route.path);
      const { itemListElement: trail } = data["@graph"][0] as {
        itemListElement: { position: number; name: string; item: string }[];
      };
      assert.deepEqual(
        trail.map((step) => step.position),
        trail.map((_, i) => i + 1),
      );
      assert.equal(trail[0].item, siteUrl);
      assert.equal(trail.at(-1)!.item, siteUrl + route.path);
      for (const step of trail)
        assert.ok(pageForPath(step.item.slice(siteUrl.length) || "/"));
    }
    assert.equal(kinds.includes("Article"), Boolean(pages[route.id].updatedOn));
    assert.doesNotMatch(
      text,
      /"(aggregateRating|review|offers|price|telephone|address|hasCredential|award)":/,
      route.path,
    );
  }
});

test("A page says which language it is in, everywhere it is asked", async () => {
  const { metadataFor, structuredData, languages, routes } = await load();
  const spanish = "/resources/medios-de-pago-apuestas-peru";
  assert.deepEqual(languages, { [spanish]: "es-PE" });
  for (const route of routes.filter((r) => r.readiness !== "reserved")) {
    const here = route.path === spanish;
    const { openGraph } = metadataFor(route.path) as {
      openGraph: { locale: string };
    };
    assert.equal(openGraph.locale, here ? "es_PE" : "en_US", route.path);
    const text = JSON.stringify(structuredData(route.path));
    for (const [, tag] of text.matchAll(/"inLanguage":"([^"]+)"/g))
      assert.equal(tag, here ? "es-PE" : "en", route.path);
  }
  const text = JSON.stringify(structuredData(spanish));
  assert.match(text, /"inLanguage"/);
  assert.match(text, /"Inicio".*"Guías".*"Pagos para apuestas en el Perú"/);
});

test("Dates are written the way the page speaks", async () => {
  const { dateText, checkedText } = await import("../lib/market-facts");
  assert.equal(dateText("2026-12-09"), "9 December 2026");
  assert.equal(dateText("2026-12-09", "es"), "9 de diciembre de 2026");
  assert.equal(dateText("2026-09", "es"), "setiembre de 2026");
  assert.equal(dateText("2024", "es"), "2024");
  // One document from the first look, one from the second.
  const both = ["yape_results", "pe_hours"];
  assert.equal(checkedText(both), "between 25 and 29 December 2026");
  assert.equal(
    checkedText(both, "es"),
    "entre el 25 y el 29 de diciembre de 2026",
  );
  assert.equal(checkedText(["pe_hours"], "es"), "el 29 de diciembre de 2026");
});

test("All seven troubles are in the page, one of them open", async () => {
  const { Cases } = await import("../components/parts/cases");
  const { troubles } = await import("../components/parts/troubles");
  const html = renderToStaticMarkup(createElement(Cases, { cases: troubles }));
  assert.equal(troubles.length, 7);
  for (const trouble of troubles)
    for (const text of [trouble.story, trouble.see, trouble.we, trouble.never])
      assert.ok(html.includes(text), trouble.id);
  assert.equal(html.match(/hidden=""/g)?.length, 6);
});
