import assert from "node:assert/strict";
import test from "node:test";
import { breakEven, monthlyCost } from "../lib/quote";

const month = { payments: 1000, average: 50, payouts: 100, transfers: 4 };

test("a quote is the sum of its parts", () => {
  const cost = monthlyCost(
    { percent: 2, fixed: 0.5, payout: 1, transfer: 10, minimum: 0 },
    month,
  );
  assert.equal(cost.volume, 50000);
  assert.equal(cost.payins, 1500);
  assert.equal(cost.payouts, 100);
  assert.equal(cost.transfers, 40);
  assert.equal(cost.total, 1640);
  assert.equal(cost.share.toFixed(2), "3.28");
});

test("a minimum counts only when the charges stay below it", () => {
  const quote = { percent: 1, fixed: 0, payout: 0, transfer: 0, minimum: 900 };
  assert.equal(monthlyCost(quote, month).total, 900);
  assert.equal(monthlyCost(quote, month).unused, 400);
  assert.equal(monthlyCost({ ...quote, percent: 2 }, month).unused, 0);
});

test("empty and impossible fields count as zero", () => {
  const cost = monthlyCost(
    { percent: NaN, fixed: -3, payout: 1, transfer: 0, minimum: 0 },
    { ...month, average: NaN },
  );
  assert.equal(cost.total, 100);
  assert.equal(cost.share, 0);
});

test("the turning point is where both quotes cost the same", () => {
  const a = { percent: 3, fixed: 0, payout: 0, transfer: 0, minimum: 0 };
  const b = { percent: 1, fixed: 1, payout: 0, transfer: 0, minimum: 0 };
  const at = breakEven(a, b, month)!;
  assert.equal(at, 50);
  assert.equal(
    monthlyCost(a, { ...month, average: at }).total,
    monthlyCost(b, { ...month, average: at }).total,
  );
  assert.equal(breakEven(a, a, month), null);
});
