import { writeFileSync } from "node:fs";
import { routes } from "../lib/content";

/** Pages that became another page, and where their visitors arrive. */
const moved: Record<string, string> = {
  "/markets/africa": "/markets",
  "/markets/latam": "/markets",
  "/contact/basic": "/contact",
  "/contact/confirmation": "/contact",
  "/brief/sheet": "/contact",
};

async function main() {
  const base = process.env.SMOKE_URL || "http://127.0.0.1:3000";
  const results: { path: string; status: number; h1: number; ok: boolean }[] =
    [];
  const pictures = new Set<string>();
  for (const [path, destination] of Object.entries(moved)) {
    const { status, headers } = await fetch(base + path, {
      redirect: "manual",
    });
    const ok = status === 307 && headers.get("location") === destination;
    results.push({ path, status, h1: 0, ok });
  }
  for (const route of routes) {
    if (route.path.includes("[") || moved[route.path]) continue;
    const response = await fetch(base + route.path, { redirect: "manual" });
    const html = await response.text();
    const h1 = (html.match(/<h1(?:\s|>)/g) || []).length;
    for (const [picture] of html.matchAll(/\/(?:stills|brand)\/[\w.-]+/g))
      pictures.add(picture);
    const expected =
      route.readiness === "reserved" || route.id === "not_found" ? 404 : 200;
    results.push({
      path: route.path,
      status: response.status,
      h1,
      ok:
        response.status === expected &&
        (expected === 404 ? html.includes("This page left") : h1 === 1) &&
        !html.includes("Internal Server Error"),
    });
  }
  // The site takes no messages, so there is nothing to send one to.
  for (const [path, expected] of [
    ["/this-route-does-not-exist", 404],
    ["/api/enquiries", 404],
    ["/robots.txt", 200],
    ["/sitemap.xml", 200],
  ] as const) {
    const { status } = await fetch(base + path);
    results.push({ path, status, h1: 0, ok: status === expected });
  }
  // Every picture a page asks for has to be there.
  for (const path of [...pictures].sort()) {
    const { status } = await fetch(base + path, { method: "HEAD" });
    results.push({ path, status, h1: 0, ok: status === 200 });
  }
  writeFileSync(
    "docs/http-verification.json",
    JSON.stringify(
      { base, checkedAt: new Date().toISOString(), results },
      null,
      2,
    ),
  );
  const failed = results.filter((r) => !r.ok);
  console.log(
    `${results.length - failed.length}/${results.length} HTTP route checks passed.`,
  );
  if (failed.length) {
    console.error(failed);
    process.exitCode = 1;
  }
}
void main();
