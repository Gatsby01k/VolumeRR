import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { channels, fault } from "../lib/channels";
import { countries, methods, products, routes, pages } from "../lib/content";
import { topics } from "../lib/domain/first-line";
import navigation from "../content/navigation.json";
import ui from "../content/ui.en.json";
import copy from "../content/content.en.json";
import sourceRoutes from "../content/route-paths.json";
import marketScope from "../content/market-scope.json";
import { localeOf, words } from "../lib/language";
import {
  checkedDay,
  checkedOn,
  comparison,
  factSources,
  marketFacts,
  type MarketId,
} from "../lib/market-facts";

assert.equal(routes.length, 49);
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
  // A button to us names a first line that exists, and no other button does.
  const { label, href, about, in: country, lang } = pages[route.id].primaryCta;
  assert.equal(
    route.primary_cta,
    label,
    `${route.path}: two names, one button`,
  );
  if (href !== "/contact") assert(!about && !country && !lang, route.path);
  assert(!about || topics.includes(about), `${route.path}: ${about}?`);
  assert(!country || countries.some((c) => c.id === country), route.path);
}
// A wrong digit in an address sends every visitor to a stranger.
for (const channel of channels) assert.equal(fault(channel), null);
assert.equal(
  new Set(channels.map((channel) => channel.kind)).size,
  channels.length,
  "content/channels.json names an app twice",
);
// What a search engine shows of a page: whole, in the page's own words and
// never the same twice.
const open = routes.filter((r) => r.readiness !== "reserved");
for (const part of ["title", "description"] as const)
  assert.equal(
    new Set(open.map((r) => r.meta[part])).size,
    open.length,
    `Two pages share a ${part}`,
  );
for (const { path, indexing, publicationState, ownerGates, meta } of open) {
  assert(meta.title.length <= 60, `${path}: the title gets cut off`);
  assert(meta.description.length <= 155, `${path}: the description is long`);
  assert.equal(meta.canonicalPath, path);
  if (publicationState !== "published") continue;
  assert.equal(indexing, "index");
  assert(meta.description.length >= 100, `${path}: the description is thin`);
  assert.deepEqual(
    ownerGates,
    [],
    `${path} waits for the owner, so search engines do not get it yet`,
  );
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
// Market facts: every figure and rule names a document from the list, every
// document has an address and a date before the check, and none is left over.
const cited = new Set<string>();
const cite = (where: string, ...ids: (string | undefined)[]) => {
  assert(ids.length, `${where} names no source`);
  for (const id of ids) {
    assert(id && factSources[id], `${where} names an unknown source: ${id}`);
    cited.add(id);
  }
};
assert(/^\d{4}-\d{2}-\d{2}$/.test(checkedOn));
assert.deepEqual(
  Object.keys(marketFacts),
  countries.map((c) => c.id),
  "content/market-facts.json must cover the listed markets in their order",
);
for (const [id, facts] of Object.entries(marketFacts)) {
  for (const item of facts.figures) cite(`${id}: ${item.text}`, item.source);
  for (const item of facts.rules) cite(`${id}: ${item.title}`, item.source);
  cite(`${id}: ${facts.paying.title}`, ...facts.paying.sources);
  cite(`${id}: ${facts.chart.title}`, ...facts.chart.sources);
  for (const row of facts.chart.rows)
    assert(
      Math.abs(row.value - Number(row.shown.replaceAll(",", ""))) < 0.051,
      `${id}: ${row.name} shows ${row.shown} for ${row.value}`,
    );
  assert(facts.open.length, `${id} has nothing left to settle?`);
}
for (const row of comparison)
  for (const c of countries) {
    const answer = row[c.id as MarketId];
    assert(answer?.text, `${row.question} has no answer for ${c.id}`);
    if (answer.source) cite(`${row.question} ${c.id}`, answer.source);
  }
// Guides name their documents by section and by line, and their tables are full.
for (const [id, page] of Object.entries(pages)) {
  const names = page.sections.flatMap((section) => [
    ...(section.sources ?? []),
    ...(section.rows ?? []).flatMap((row) => row[2] ?? []),
  ]);
  if (names.length) cite(`Guide ${id}`, ...names);
  // A page in another language has the words around it and the names of its
  // documents in that language too.
  const locale = localeOf(page.path);
  assert(words[locale], `${id}: lib/language.ts has no words for ${locale}`);
  if (locale === "es")
    for (const name of names)
      assert(factSources[name].es, `${id}: ${name} has no name in Spanish`);
  if (page.updatedOn) {
    assert(/^\d{4}-\d{2}-\d{2}$/.test(page.updatedOn));
    for (const name of names)
      assert(
        checkedDay(name) <= page.updatedOn,
        `${id} is older than its look at ${name}`,
      );
  }
  assert.equal(
    new Set(page.sections.map((section) => section.heading)).size,
    page.sections.length,
    `${id} uses a heading twice`,
  );
  for (const { heading, table, more } of page.sections) {
    for (const row of table?.rows ?? [])
      assert(
        row.length === table!.heads.length && row.every(Boolean),
        `${id}, ${heading}: an unfinished line in the table`,
      );
    if (more)
      assert(
        open.some((r) => r.path === more.href),
        `${id}, ${heading}: no page at ${more.href}`,
      );
  }
}
// The page about ways to pay cites some of the same documents in its text.
const methodsPage = readFileSync("components/views/methods.tsx", "utf8");
for (const id of Object.keys(factSources))
  if (methodsPage.includes(`"${id}"`)) cited.add(id);
for (const [id, source] of Object.entries(factSources)) {
  assert(cited.has(id), `No fact uses the source ${id}`);
  assert.equal(new URL(source.url).protocol, "https:", `${id} needs https`);
  assert(source.publisher && source.title && source.where);
  assert(
    source.language in words.en.foreign,
    `${id}: lib/language.ts does not know ${source.language}`,
  );
  assert(
    source.published === null ||
      (/^\d{4}(-\d{2}){0,2}$/.test(source.published) &&
        source.published <= checkedDay(id)),
    `${id} was published after the check, on ${source.published}`,
  );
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
const stills = readdirSync("public/stills");
for (const [has, lacks] of [
  [".webp", ".avif"],
  [".avif", ".webp"],
])
  for (const file of stills.filter((name) => name.endsWith(has)))
    assert(
      stills.includes(file.replace(has, lacks)),
      `${file} has no ${lacks} copy: run node scripts/light-pictures.mjs`,
    );
console.log(
  `Content validated: ${routes.length} route contracts, ${routes.filter((r) => r.readiness !== "reserved").length} implemented routes, ${countries.length} markets, ${products.length} products, ${methods.length} method references, ${cited.size} documents behind the market facts.`,
);
