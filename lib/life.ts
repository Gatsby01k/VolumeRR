// The states of a payment and what may follow each one. The map on the
// lifecycle page is drawn from this list, x and y are its stations.

export type LifeId =
  | "received"
  | "sent"
  | "declined"
  | "expired"
  | "unknown"
  | "paid"
  | "late"
  | "settled"
  | "refunded";
export type LifeState = {
  id: LifeId;
  name: string;
  means: string;
  you: string;
  next: LifeId[];
  x: number;
  y: number;
};

export const life: LifeState[] = [
  {
    id: "received",
    name: "Received",
    means:
      "We have your instruction and your reference. Nothing has left yet, so it can still be refused or withdrawn.",
    you: "Store the reference. Repeating the call returns this same payment.",
    next: ["sent", "declined"],
    x: 8,
    y: 40,
  },
  {
    id: "sent",
    name: "Sent",
    means:
      "The processor has taken the request. The customer may be looking at it right now, but no money has moved.",
    you: "Show that you are waiting. Do not release anything.",
    next: ["paid", "declined", "expired", "unknown"],
    x: 29,
    y: 40,
  },
  {
    id: "declined",
    name: "Not paid",
    means:
      "Refused before sending, declined by the customer or failed at the processor. No money moved.",
    you: "Offer another way to pay. If the statement ever disagrees, the payment is reopened and both messages stay in its history.",
    next: [],
    x: 51,
    y: 10,
  },
  {
    id: "unknown",
    name: "Unknown",
    means:
      "It was sent and the answer got lost. The money stays set aside while the processor’s record is checked.",
    you: "Wait. There is no way to send it again, and that is on purpose.",
    next: ["paid", "declined"],
    x: 51,
    y: 62,
  },
  {
    id: "expired",
    name: "No answer",
    means:
      "The request ran out before anybody answered it. That is not yet proof that nothing was paid.",
    you: "Close the order if you like, but keep listening for this reference.",
    next: ["late"],
    x: 51,
    y: 90,
  },
  {
    id: "paid",
    name: "Paid",
    means:
      "The processor’s record shows the money under your reference. This is the only state that releases an order.",
    you: "Deliver. The amount is now part of your available money.",
    next: ["settled", "refunded"],
    x: 72,
    y: 40,
  },
  {
    id: "late",
    name: "Paid late",
    means:
      "The money arrived after the order had closed. It is kept apart until somebody decides.",
    you: "Use it for a new order or send it back.",
    next: ["refunded", "settled"],
    x: 72,
    y: 90,
  },
  {
    id: "settled",
    name: "Settled",
    means:
      "It reached your bank as part of a settlement, and your bank’s statement shows it.",
    you: "Finance can close it.",
    next: ["refunded"],
    x: 93,
    y: 40,
  },
  {
    id: "refunded",
    name: "Refunded",
    means:
      "All or part of it went back to the wallet it came from. The refund is a record of its own, with its own result.",
    you: "Tell the customer how much is on its way back.",
    next: [],
    x: 93,
    y: 90,
  },
];

export const lifeById = Object.fromEntries(
  life.map((state) => [state.id, state]),
) as Record<LifeId, LifeState>;
