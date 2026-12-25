// The payment a visitor can make on the site. It is a simulation: nothing is
// sent anywhere. The rules are the ones the service is designed around, so the
// demonstration cannot promise what the design refuses:
//  - an instruction is recorded once, under the merchant's own reference;
//  - "accepted" is never shown as "paid";
//  - without a final answer the outcome is unknown and the money stays held;
//  - what may already be paid is not sent again;
//  - only evidence from the processor closes the record.
// `tests/simulation.test.ts` holds these rules to account.

export type SimMarket = "ghana" | "peru" | "tanzania";
export type Choice = "approve" | "decline" | "silence";

export type Till = {
  market: SimMarket;
  country: string;
  currency: string;
  /** Amounts in the smallest unit of the currency. */
  amounts: number[];
  opening: number;
  /** What the customer sees and does. Neutral on purpose: no wallet's design. */
  prompt: string;
  approve: string;
};

export const tills: Record<SimMarket, Till> = {
  ghana: {
    market: "ghana",
    country: "Ghana",
    currency: "GHS",
    amounts: [15000, 4000, 60000],
    opening: 248000,
    prompt: "Mobile money request",
    approve: "Approve with PIN",
  },
  peru: {
    market: "peru",
    country: "Peru",
    currency: "PEN",
    amounts: [4500, 1500, 18000],
    opening: 93000,
    prompt: "Wallet payment request",
    approve: "Approve in the wallet",
  },
  tanzania: {
    market: "tanzania",
    country: "Tanzania",
    currency: "TZS",
    amounts: [2500000, 800000, 9000000],
    opening: 41000000,
    prompt: "Mobile money request",
    approve: "Approve with PIN",
  },
};

export type PayState =
  | "ready"
  | "asked"
  | "approving"
  | "confirmed"
  | "settled"
  | "declined"
  | "unknown"
  | "closed_unpaid";

export type PhoneView = "request" | "pin" | "approved" | "declined" | "expired";

export type StatementLine = {
  text: string;
  /** Signed, smallest unit. Absent when the line moves no money. */
  amount?: number;
  /** Position at the processor after this line. */
  position: number;
};

export type Step = {
  /** Seconds after the choice. Compressed: real payments take longer. */
  at: number;
  state: PayState;
  phone?: PhoneView;
  event?: { name: string; text: string };
  line?: StatementLine;
};

export type Payment = {
  market: SimMarket;
  reference: string;
  amount: number;
  opening: number;
  currency: string;
};

export function newPayment(
  market: SimMarket,
  amount = tills[market].amounts[0],
  reference = "order_4821",
): Payment {
  const till = tills[market];
  return {
    market,
    reference,
    amount,
    opening: till.opening,
    currency: till.currency,
  };
}

/** What has happened before the customer answers. */
export function opening(payment: Payment): Step[] {
  return [
    {
      at: 0,
      state: "asked",
      event: {
        name: "payment.received",
        text: `Recorded once, under your reference ${payment.reference}.`,
      },
    },
    {
      at: 0,
      state: "asked",
      phone: "request",
      event: {
        name: "payment.with_processor",
        text: "The licensed processor is asking the customer. Not paid yet.",
      },
    },
  ];
}

export function after(payment: Payment, choice: Choice): Step[] {
  const { amount, opening: start, reference } = payment;
  if (choice === "decline")
    return [
      { at: 0, state: "asked", phone: "declined" },
      {
        at: 0.9,
        state: "declined",
        event: {
          name: "payment.declined",
          text: "The customer said no. No money moved, so you can ask again.",
        },
        line: { text: `${reference}, nothing taken`, position: start },
      },
    ];
  if (choice === "silence")
    return [
      { at: 0, state: "asked", phone: "expired" },
      {
        at: 1.1,
        state: "unknown",
        event: {
          name: "payment.unknown",
          text: "No final answer. The order stays open, because a late payment can still arrive.",
        },
      },
      {
        at: 2.6,
        state: "unknown",
        event: {
          name: "payment.checked",
          text: `Asked the processor again about ${reference}. Nothing new was sent.`,
        },
      },
      {
        at: 4.4,
        state: "closed_unpaid",
        event: {
          name: "payment.not_paid",
          text: "The processor’s statement shows nothing was taken. Closed.",
        },
        line: { text: `${reference}, nothing taken`, position: start },
      },
    ];
  return [
    { at: 0, state: "approving", phone: "pin" },
    { at: 1, state: "approving", phone: "approved" },
    {
      at: 1.7,
      state: "confirmed",
      event: {
        name: "payment.confirmed",
        text: "Paid. Reference, amount and currency match.",
      },
      line: {
        text: `${reference}, collected`,
        amount,
        position: start + amount,
      },
    },
    {
      at: 3.6,
      state: "confirmed",
      event: {
        name: "settlement.sent",
        text: "The processor pays your verified bank account, on the agreed day.",
      },
      line: {
        text: "Settlement to your bank",
        amount: -(start + amount),
        position: 0,
      },
    },
    {
      at: 5.2,
      state: "settled",
      event: {
        name: "settlement.received",
        text: "Your bank’s receipt matches. The record is closed.",
      },
    },
  ];
}

/** Everything that has happened `seconds` after the choice. */
export function history(
  payment: Payment,
  choice: Choice | null,
  seconds: number,
): Step[] {
  const steps = opening(payment);
  if (!choice) return steps;
  return [
    ...steps,
    ...after(payment, choice).filter((step) => step.at <= seconds),
  ];
}
export const lengthOf = (payment: Payment, choice: Choice) =>
  Math.max(...after(payment, choice).map((step) => step.at));

/* ---------- One payout without an answer ---------- */

export type PayoutStage = "sent" | "unknown" | "resolved";
export type Desk = {
  /** Money the merchant can still use at the processor. */
  available: number;
  /** Held for this payout until there is proof. */
  held: number;
  /** What has really left, whether or not anybody knows it yet. */
  left: number;
  sends: number;
  refusals: number;
};
export type PayoutCase = {
  stage: PayoutStage;
  amount: number;
  opening: number;
  /** An integration that simply sends again when no answer comes. */
  retry: Desk;
  /** The same payout under the rules above. */
  rail: Desk;
};

export function newPayout(amount = 40000, start = 200000): PayoutCase {
  const desk: Desk = {
    available: start - amount,
    held: amount,
    left: amount,
    sends: 1,
    refusals: 0,
  };
  return {
    stage: "unknown",
    amount,
    opening: start,
    // The answer was lost, not the payment: the money has left once already.
    retry: { ...desk },
    rail: { ...desk },
  };
}

/** Somebody presses "Send again" on both sides. */
export function sendAgain(state: PayoutCase): PayoutCase {
  if (state.stage !== "unknown") return state;
  const { retry, rail, amount } = state;
  const possible = retry.available >= amount;
  return {
    ...state,
    retry: possible
      ? {
          ...retry,
          available: retry.available - amount,
          held: retry.held + amount,
          left: retry.left + amount,
          sends: retry.sends + 1,
        }
      : retry,
    rail: { ...rail, refusals: rail.refusals + 1 },
  };
}

/** The processor's statement arrives and shows every payment that went out. */
export function readStatement(state: PayoutCase): PayoutCase {
  if (state.stage !== "unknown") return state;
  return {
    ...state,
    stage: "resolved",
    retry: { ...state.retry, held: 0 },
    rail: { ...state.rail, held: 0 },
  };
}

/** What the merchant paid beyond the one payout it meant to make. */
export const overpaid = (state: PayoutCase, desk: Desk) =>
  desk.left - state.amount;

/* ---------- Writing amounts ---------- */

/** 1250000 → "12,500.00". Kept free of locale data on purpose. */
export function amountText(minor: number, sign = false) {
  const value = Math.abs(minor);
  const whole = Math.floor(value / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const text = `${whole}.${String(value % 100).padStart(2, "0")}`;
  if (minor < 0) return `−${text}`;
  return sign && minor > 0 ? `+${text}` : text;
}
export const moneyText = (currency: string, minor: number) =>
  `${currency} ${amountText(minor)}`;
