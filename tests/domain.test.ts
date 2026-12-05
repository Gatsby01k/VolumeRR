import test from "node:test";
import assert from "node:assert/strict";
import { validateEnquiry, normalizePayload } from "../lib/domain/enquiry";
import { sanitizeBrief, serializeBrief, emptyBrief } from "../lib/domain/brief";
import fixtures from "../contracts/enquiry.fixtures.json";
import type { WebsiteEnquiryPayload } from "../contracts/content-model";

for (const fixture of fixtures.cases)
  test(`Enquiry contract: ${fixture.name}`, () => {
    assert.equal(validateEnquiry(fixture.payload).valid, fixture.expectedValid);
  });
test("Registry rejects unknown market and ISO currency", () => {
  const base = fixtures.cases.find((f) => f.expectedValid)!.payload;
  assert.equal(
    validateEnquiry({ ...base, marketIds: ["unknown"] }).valid,
    false,
  );
  assert.equal(
    validateEnquiry({
      ...base,
      expectedMonthlyAmount: 20,
      expectedMonthlyCurrency: "ZZZ",
    }).valid,
    false,
  );
});
test("Optional empty website is omitted before validation", () => {
  const base = fixtures.cases.find((f) => f.expectedValid)!.payload;
  assert.equal(validateEnquiry({ ...base, website: "   " }).valid, true);
  assert(!("website" in (normalizePayload({ website: " " }) as object)));
});
test("Brief storage never includes personal or arbitrary free-text values", () => {
  const raw = serializeBrief({
    ...emptyBrief,
    marketIds: ["ghana"],
    flowIds: ["payout"],
    otherMarkets: ["private free text"],
    ...{
      company: "Secret",
      email: "secret@example.com",
      requirements: "Secret",
    },
  });
  assert(
    !raw.includes("Secret") &&
      !raw.includes("private free text") &&
      !raw.includes("secret@example.com"),
  );
});
test("Saved brief removes unknown choices and rejects stale session data", () => {
  const saved = {
    ...emptyBrief,
    marketIds: ["ghana", "unknown"],
    flowIds: ["payout", "bogus"],
    updatedAt: new Date().toISOString(),
  };
  assert.deepEqual(sanitizeBrief(saved).brief.marketIds, ["ghana"]);
  assert.deepEqual(sanitizeBrief(saved).brief.flowIds, ["payout"]);
  assert.equal(sanitizeBrief(saved).changed, true);
  assert.deepEqual(
    sanitizeBrief({ ...saved, updatedAt: "2020-01-01" }).brief.marketIds,
    [],
  );
});
test("Markets excluded or deferred by the foundation are refused in briefs and enquiries", () => {
  const base = fixtures.cases.find((f) => f.expectedValid)!.payload;
  for (const id of ["india", "kenya"]) {
    assert.equal(
      validateEnquiry({ ...base, marketIds: [id] }).valid,
      false,
      `${id} must not be accepted as a listed market`,
    );
    const saved = sanitizeBrief({
      ...emptyBrief,
      marketIds: [id, "ghana"],
      updatedAt: new Date().toISOString(),
    });
    assert.deepEqual(saved.brief.marketIds, ["ghana"]);
    assert.equal(saved.changed, true);
  }
});
test("Stablecoin settlement is no longer offered or accepted", () => {
  const base = fixtures.cases.find((f) => f.expectedValid)!.payload;
  assert.equal(
    validateEnquiry({ ...base, settlementPreference: "bank" }).valid,
    true,
  );
  for (const extra of [
    { settlementPreference: "stablecoin" },
    { settlementAsset: "USDC" },
    { settlementNetwork: "Tron" },
  ])
    assert.equal(validateEnquiry({ ...base, ...extra }).valid, false);
  const saved = sanitizeBrief({
    ...emptyBrief,
    settlementPreference: "stablecoin",
    updatedAt: new Date().toISOString(),
  });
  assert.equal(saved.brief.settlementPreference, undefined);
  assert.equal(saved.changed, true);
});
