// Invented figures for the two previews of the merchant's screens. The sums
// are worked out here, so a preview can never show books that do not balance.
// All amounts are in minor units.

export type DeskState =
  | "paid"
  | "late"
  | "declined"
  | "unknown"
  | "approval"
  | "transit";
export type DeskEntry = {
  id: string;
  kind: "Pay-in" | "Payout" | "Settlement";
  amount: number;
  time: string;
  state: DeskState;
  /** Where the money of this entry stands. */
  place: "available" | "reserved" | "transit" | "apart" | null;
  needsYou: boolean;
  next: string;
  log: { at: string; text: string }[];
};

export const deskStates: Record<
  DeskState,
  { label: string; lamp: "good" | "bad" | "open" | "off" }
> = {
  paid: { label: "Paid", lamp: "good" },
  late: { label: "Paid late", lamp: "open" },
  declined: { label: "Declined", lamp: "bad" },
  unknown: { label: "Unknown", lamp: "open" },
  approval: { label: "Waiting for approval", lamp: "open" },
  transit: { label: "On its way", lamp: "good" },
};

/** Free to use this morning, besides what the entries below account for. */
const FREE = 18_270_00;

export const deskEntries: DeskEntry[] = [
  {
    id: "payout_0092",
    kind: "Payout",
    amount: 1_240_00,
    time: "09:44",
    state: "approval",
    place: "reserved",
    needsYou: true,
    next: "A second person has to approve it. The amount is already set aside.",
    log: [
      { at: "09:44", text: "Prepared by one person, 1,240.00 set aside" },
      { at: "09:44", text: "Sent to a second person for approval" },
    ],
  },
  {
    id: "order_4821",
    kind: "Pay-in",
    amount: 150_00,
    time: "09:41",
    state: "paid",
    place: "available",
    needsYou: false,
    next: "Nothing to do. The order can be released.",
    log: [
      { at: "09:41:02", text: "Received under your reference" },
      { at: "09:41:03", text: "Request shown on the customer’s phone" },
      { at: "09:41:26", text: "Confirmed by the processor" },
    ],
  },
  {
    id: "payout_0093",
    kind: "Payout",
    amount: 400_00,
    time: "09:38",
    state: "unknown",
    place: "reserved",
    needsYou: false,
    next: "Do not send it again. The processor has been asked for the result and the money stays set aside.",
    log: [
      { at: "09:38:10", text: "Sent once to the processor" },
      { at: "09:38:40", text: "The reply did not arrive" },
      { at: "09:39:00", text: "Result requested, 400.00 stays reserved" },
    ],
  },
  {
    id: "order_4820",
    kind: "Pay-in",
    amount: 75_00,
    time: "09:36",
    state: "declined",
    place: null,
    needsYou: false,
    next: "The customer said no. Offer another way to pay, or a new request.",
    log: [
      { at: "09:36:12", text: "Request shown on the customer’s phone" },
      { at: "09:36:31", text: "Declined by the customer" },
    ],
  },
  {
    id: "order_4809",
    kind: "Pay-in",
    amount: 320_00,
    time: "08:15",
    state: "late",
    place: "apart",
    needsYou: true,
    next: "The customer paid after the order had closed. Keep it for a new order, or send it back.",
    log: [
      { at: "07:58", text: "The request ran out without an answer" },
      { at: "08:15", text: "Payment arrived after all, kept apart" },
    ],
  },
  {
    id: "settle_0017",
    kind: "Settlement",
    amount: 6_000_00,
    time: "08:00",
    state: "transit",
    place: "transit",
    needsYou: false,
    next: "It counts as received when your bank’s statement shows it.",
    log: [
      { at: "08:00", text: "Approved by two people" },
      { at: "08:04", text: "The processor confirmed the transfer" },
    ],
  },
];

const sum = (place: DeskEntry["place"]) =>
  deskEntries
    .filter((entry) => entry.place === place)
    .reduce((total, entry) => total + entry.amount, 0);

/** What the merchant has at the processor, split by what may be done with it. */
export const deskPosition = [
  {
    id: "available",
    label: "Available",
    amount: FREE + sum("available"),
    note: "You can pay out or settle this now.",
  },
  {
    id: "reserved",
    label: "Set aside",
    amount: sum("reserved"),
    note: "Payouts waiting for approval or for proof.",
  },
  {
    id: "transit",
    label: "On its way",
    amount: sum("transit"),
    note: "Sent to your bank, not yet on its statement.",
  },
  {
    id: "apart",
    label: "Kept apart",
    amount: sum("apart"),
    note: "Waits for your decision.",
  },
] as const;
export const deskTotal = deskPosition.reduce(
  (total, part) => total + part.amount,
  0,
);

export type StatementLine = {
  id: string;
  label: string;
  amount: number;
  text: string;
};
/** One settlement, line by line. */
export const statementLines: StatementLine[] = [
  {
    id: "opening",
    label: "Left from the day before",
    amount: 12_480_00,
    text: "What the processor still held for you when the period began. It has to equal the end of the previous statement, or the period does not open.",
  },
  {
    id: "collected",
    label: "Collected, 214 payments",
    amount: 48_260_00,
    text: "Every pay-in the processor confirmed, each under your own reference. You can open the line and see all 214.",
  },
  {
    id: "refunds",
    label: "Refunds, 3",
    amount: -310_00,
    text: "Money that went back to the wallets it came from. A refund never exceeds the payment it belongs to.",
  },
  {
    id: "charges",
    label: "Processor’s charges",
    amount: -912_40,
    text: "What the processor keeps for its own work under your contract with it. Our service fee is not here: we invoice it separately and never take it out of your settlement.",
  },
  {
    id: "payouts",
    label: "Payouts, 37",
    amount: -21_450_00,
    text: "What left for your players, sellers or staff. Each one left once.",
  },
  {
    id: "held",
    label: "Held for an open question",
    amount: -400_00,
    text: "One payout without a proven result. It stays with the processor until its record says how the payout ended, and is then paid out or given back to you.",
  },
];
export const settled = statementLines.reduce(
  (total, line) => total + line.amount,
  0,
);

/** What is still owed when the bank shows less than was sent. */
export const stillOpen = (received: number) => Math.max(0, settled - received);
