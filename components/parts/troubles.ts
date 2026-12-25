import type { Case } from "./cases";

/** Seven ways a payment goes wrong, and the rule for each. */
export const troubles: Case[] = [
  {
    id: "lost",
    title: "The reply never came",
    story:
      "A payout was sent and the connection broke before the answer. The recipient may have the money, or not.",
    see: "Unknown, with the time it was sent and what is being done about it.",
    we: "Ask the processor for the result, keep the money set aside and look for the payout in the statement.",
    you: "Wait. Tell the recipient that the payment is being checked.",
    never: "Send it again, or send it through somebody else.",
  },
  {
    id: "late",
    title: "The customer paid too late",
    story:
      "The request ran out and you closed the order. Ten minutes later the customer approved it after all.",
    see: "Paid late, under the same reference, kept apart from your available money.",
    we: "Record the money as it arrived and connect it to the order it was meant for.",
    you: "Use it for a new order or send it back to the wallet it came from.",
    never: "Pretend it did not arrive because the order was closed.",
  },
  {
    id: "twice",
    title: "The same order was sent twice",
    story:
      "Your server was not sure the first request got through, so it repeated it.",
    see: "One payment. Both requests return the same record.",
    we: "Recognise the repeated reference and answer with the first payment.",
    you: "Nothing, as long as both requests carry the same reference.",
    never: "Give a repeated request a new reference to get it through.",
  },
  {
    id: "changed",
    title: "It failed, and then it was paid",
    story:
      "The processor reported a failure. Its statement later shows that the money left anyway.",
    see: "A conflict on this payment, and the affected money frozen.",
    we: "Keep both messages, stop further payouts from that money and take it up with the processor.",
    you: "Check with the recipient. Do not pay the same thing again.",
    never: "Delete the first message so that the second one fits.",
  },
  {
    id: "short",
    title: "The bank received less",
    story:
      "A settlement of 37,667.60 left the processor. Your bank shows 30,000.00.",
    see: "7,667.60 still open, on that settlement.",
    we: "Close the part that arrived and follow the rest until it does.",
    you: "Send us the bank’s line if we do not have it yet.",
    never: "Mark the whole settlement as received.",
  },
  {
    id: "stop",
    title: "Somebody wants to stop it",
    story:
      "The wrong recipient was approved and the payout has already gone to the processor.",
    see: "Cancellation requested, result still open.",
    we: "Ask the processor to stop it and report what it did in the end.",
    you: "Treat the money as gone until the processor says otherwise.",
    never: "Promise the money back before there is an answer.",
  },
  {
    id: "down",
    title: "The processor is down",
    story: "Requests time out, and its status page is green.",
    see: "New payouts paused, with the reason and the payouts already on their way.",
    we: "Stop sending, keep watching what is already out and match it once the records are back.",
    you: "Tell your customers that new payouts have to wait.",
    never: "Move payouts that are already out to another route.",
  },
];
