// The messages of one payment in five situations, for the developers' page.
// An example of the design, not a published API.

export type Situation = "paid" | "declined" | "unknown" | "late" | "repeated";
export type Message = {
  from: "you" | "us";
  at: string;
  title: string;
  note: string;
  body: string;
};

export const situations: { id: Situation; label: string; story: string }[] = [
  {
    id: "paid",
    label: "The customer pays",
    story: "The customer approves within half a minute.",
  },
  {
    id: "declined",
    label: "The customer says no",
    story: "They see the amount and change their mind.",
  },
  {
    id: "unknown",
    label: "The reply gets lost",
    story: "The customer approves, and the processor’s answer never arrives.",
  },
  {
    id: "late",
    label: "They pay too late",
    story: "The order has closed when the approval comes.",
  },
  {
    id: "repeated",
    label: "You send it twice",
    story: "Your server repeats the call after a timeout.",
  },
];

const json = (value: object) => JSON.stringify(value, null, 2);
const REFERENCE = "order_4821";

const request: Message = {
  from: "you",
  at: "09:41:02",
  title: "POST /payments",
  note: "Your call",
  body: json({
    reference: REFERENCE,
    direction: "pay_in",
    amount: "150.00",
    currency: "GHS",
    wallet: "mtn_mobile_money",
  }),
};
const accepted: Message = {
  from: "us",
  at: "09:41:02",
  title: "202 Accepted",
  note: "On its way. Not paid.",
  body: json({
    reference: REFERENCE,
    status: "received",
    version: 1,
    release_goods: false,
  }),
};
const event = (
  at: string,
  type: string,
  version: number,
  note: string,
  more: object,
): Message => ({
  from: "us",
  at,
  title: type,
  note,
  body: json({
    event: `evt_3017${version}`,
    reference: REFERENCE,
    version,
    ...more,
  }),
});

/** Every situation starts with the same call and must end with a clear order. */
export const exchange: Record<Situation, Message[]> = {
  paid: [
    request,
    accepted,
    event("09:41:26", "payment.paid", 3, "Confirmed by the processor", {
      status: "paid",
      release_goods: true,
    }),
  ],
  declined: [
    request,
    accepted,
    event("09:41:19", "payment.declined", 3, "Final. No money moved.", {
      status: "declined",
      reason: "declined_by_customer",
      release_goods: false,
    }),
  ],
  unknown: [
    request,
    accepted,
    event("09:42:02", "payment.unknown", 3, "Nobody can say yet", {
      status: "unknown",
      send_again: false,
      release_goods: false,
    }),
    event("10:20:00", "payment.paid", 4, "Found on the processor’s statement", {
      status: "paid",
      proof: "processor_statement",
      release_goods: true,
    }),
  ],
  late: [
    request,
    accepted,
    event("09:46:02", "payment.expired", 3, "Nobody answered", {
      status: "expired",
      release_goods: false,
    }),
    event("09:58:40", "payment.paid_late", 4, "Money arrived after all", {
      status: "paid_late",
      needs_decision: ["new_order", "refund"],
      release_goods: false,
    }),
  ],
  repeated: [
    request,
    accepted,
    { ...request, at: "09:41:12", note: "The same call again" },
    {
      from: "us",
      at: "09:41:12",
      title: "200 OK",
      note: "The first payment, not a second one",
      body: json({
        reference: REFERENCE,
        status: "received",
        version: 1,
        repeated: true,
        release_goods: false,
      }),
    },
  ],
};
