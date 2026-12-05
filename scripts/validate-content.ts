import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { countries, methods, products, routes, pages } from "../lib/content";
import navigation from "../content/navigation.json";
import ui from "../content/ui.en.json";
import copy from "../content/content.en.json";
import sourceRoutes from "../content/route-paths.json";
import marketScope from "../content/market-scope.json";

assert.equal(routes.length, 43);
assert.equal(
  new Set(routes.map((r) => r.path)).size,
  routes.length,
  "Routes must be unique",
);
assert.deepEqual(
  ui,
  copy.global,
  "The client UI copy must match the canonical content",
);
assert.deepEqual(
  sourceRoutes,
  routes.filter((r) => r.readiness !== "reserved").map((r) => r.path),
  "The client route allowlist must match the route manifest",
);
for (const route of routes) {
  assert(pages[route.id], `Missing copy: ${route.id}`);
  assert.equal(pages[route.id].path, route.path);
  assert(route.meta.title && route.meta.description);
  if (route.readiness === "reserved")
    assert(!route.navigation && route.indexing === "noindex");
}
// Foundation v1.2 market scope: every listed market carries its decided stage,
// and a market the foundation excluded or deferred cannot be listed or routed.
assert.deepEqual(
  countries.map((c) => [c.id, c.stage]),
  marketScope.listed.map((m) => [m.countryId, m.stage]),
  "content/markets.json must match the listed markets and stages in content/market-scope.json",
);
for (const m of marketScope.notListed) {
  assert(
    !countries.some((c) => c.id === m.countryId || c.iso2 === m.iso2),
    `${m.countryId} is ${m.decision} in the foundation and cannot be listed`,
  );
  const route = routes.find((r) => r.path === `/markets/${m.countryId}`);
  assert(
    !route || route.readiness === "reserved",
    `${m.countryId} must not have a published market route`,
  );
}
for (const c of countries) {
  assert(ui.marketStage[c.stage], `Missing stage label for ${c.id}`);
  assert(c.stageNote.trim().length > 0, `Missing stage note for ${c.id}`);
  assert(
    routes.some(
      (r) => r.path === `/markets/${c.id}` && r.readiness !== "reserved",
    ),
    `Missing market route for ${c.id}`,
  );
  assert(/^[A-Z]{2}$/.test(c.iso2));
  assert(Intl.supportedValuesOf("currency").includes(c.currency));
  for (const id of c.methodIds)
    assert(
      methods.some((m) => m.id === id),
      `Unknown method ${id}`,
    );
  for (const a of c.availability) {
    assert(products.some((p) => p.id === a.flowId));
    if (a.state === "available") assert(a.reviewedAt && a.evidenceIds.length);
  }
}
for (const item of navigation.items)
  for (const child of [
    item,
    ...("children" in item ? item.children || [] : []),
  ])
    assert(
      routes.some((r) => r.path === child.href && r.readiness !== "reserved"),
      `Invalid nav ${child.href}`,
    );
for (const path of [
  "public/brand/wordmark.webp",
  "public/brand/manta.webp",
  "public/fonts/Manrope.variable.woff2",
  "public/fonts/Unbounded.variable.woff2",
])
  assert(existsSync(path), `Missing ${path}`);
console.log(
  `Content validated: ${routes.length} route contracts, ${routes.filter((r) => r.readiness !== "reserved").length} implemented routes, ${countries.length} markets, ${products.length} products, ${methods.length} method references.`,
);
