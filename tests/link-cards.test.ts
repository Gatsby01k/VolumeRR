import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import robots from "../app/robots";
import { routes } from "../lib/content";
import { metadataFor } from "../lib/page-metadata";
import { siteAddress } from "../lib/site-url";

test("Localhost never becomes the public address of the site", () => {
  const vercel = "shop.example";
  assert.equal(
    siteAddress("https://own.example/", vercel),
    "https://own.example",
  );
  assert.equal(siteAddress(undefined, vercel), "https://shop.example");
  assert.equal(
    siteAddress("http://localhost:3000", vercel),
    "https://shop.example",
  );
  for (const chosen of [undefined, "", "http://localhost:3000"])
    assert.match(siteAddress(chosen), /^https:\/\/(?!localhost)[^/]+$/);
  assert.throws(() => siteAddress("own.example"));
});

test("Link card services may open the pages while search engines stay out", () => {
  const rules = [robots().rules].flat();
  const ruleFor = (name: string) =>
    rules.find((rule) => [rule.userAgent].flat().includes(name));
  for (const reader of ["Twitterbot", "LinkedInBot", "facebookexternalhit"]) {
    assert.equal(ruleFor(reader)?.allow, "/", reader);
    assert.equal(ruleFor(reader)?.disallow, undefined, reader);
  }
  assert.equal(ruleFor("Googlebot"), undefined);
  assert.equal(ruleFor("*")?.disallow, "/");
  assert.equal(ruleFor("*")?.allow, undefined);
});

test("Every open page has a card picture of the declared size", () => {
  const png = readFileSync("app/opengraph-image.png");
  const open = routes.filter(
    (route) => route.readiness !== "reserved" && !route.path.includes("["),
  );
  assert.ok(open.length > 30);
  for (const route of open) {
    const images = metadataFor(route.path).openGraph?.images;
    assert.deepEqual(
      [images].flat().map((image) => ({ ...(image as object), alt: "" })),
      [
        {
          url: "/opengraph-image.png",
          width: png.readUInt32BE(16),
          height: png.readUInt32BE(20),
          alt: "",
        },
      ],
      route.path,
    );
  }
});
