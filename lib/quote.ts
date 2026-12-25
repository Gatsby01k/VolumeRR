// Two quotes on the same month. Works for any provider and any currency.

export type Month = {
  payments: number;
  average: number;
  payouts: number;
  transfers: number;
};
export type Quote = {
  /** Percent of each pay-in. */
  percent: number;
  /** Fixed amount on each pay-in. */
  fixed: number;
  /** Fixed amount on each payout. */
  payout: number;
  /** Fixed amount on each transfer to the bank. */
  transfer: number;
  /** The least the provider charges in a month. */
  minimum: number;
};

const amount = (value: number) =>
  Number.isFinite(value) && value > 0 ? value : 0;

export function monthlyCost(quote: Quote, month: Month) {
  const payments = amount(month.payments);
  const volume = payments * amount(month.average);
  const payins =
    (volume * amount(quote.percent)) / 100 + payments * amount(quote.fixed);
  const payouts = amount(month.payouts) * amount(quote.payout);
  const transfers = amount(month.transfers) * amount(quote.transfer);
  const charges = payins + payouts + transfers;
  const total = Math.max(charges, amount(quote.minimum));
  return {
    volume,
    payins,
    payouts,
    transfers,
    /** What is paid only because the minimum was not reached. */
    unused: total - charges,
    total,
    share: volume ? (total / volume) * 100 : 0,
  };
}

/** The average payment at which both quotes cost the same, if there is one. */
export function breakEven(a: Quote, b: Quote, month: Month) {
  const slope = (quote: Quote) =>
    (amount(month.payments) * amount(quote.percent)) / 100;
  const base = (quote: Quote) =>
    monthlyCost({ ...quote, percent: 0, minimum: 0 }, month).total;
  const tilt = slope(a) - slope(b);
  if (!tilt) return null;
  const at = (base(b) - base(a)) / tilt;
  return at > 0 ? at : null;
}
