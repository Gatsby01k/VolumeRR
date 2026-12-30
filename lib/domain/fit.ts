// "Can we work together?" as three questions. The answers repeat the rules of
// the service: a local licence where the law asks for one, no offshore licence
// in its place, and no promise while a route is still being prepared.
import type {
  CountryId,
  CtaContext,
  MarketStage,
} from "@/contracts/content-model";

export type Trade = "betting" | "digital" | "other";
export type Licence = "local" | "applied" | "offshore" | "none";
export type Fit = {
  verdict: "talk" | "later" | "not_yet" | "no";
  /** The gate that holds it back, or null when nothing does. */
  held: "country" | "licence" | null;
  title: string;
  text: string;
};

export const trades: { id: Trade; label: string }[] = [
  { id: "betting", label: "Betting or gaming" },
  { id: "digital", label: "Digital goods or services" },
  { id: "other", label: "Something else" },
];
export const licences: { id: Licence; label: string }[] = [
  { id: "local", label: "Yes, a local one" },
  { id: "applied", label: "We have applied" },
  { id: "offshore", label: "Only offshore" },
  { id: "none", label: "No" },
];

/** What the first conversation needs, whatever the answer. */
export const papers = [
  "Company registration, and who owns and controls the company",
  "The licence or registration for the country, where one is required",
  "Your site or app, and what customers pay for",
  "Which way the money goes: in, out or both",
  "A bank account in the company’s name for settlement",
];
/** The same five in a few words, for a card with little room. */
export const papersInShort = [
  "Registration and owners",
  "The licence, if required",
  "Your site or app",
  "Money in, out or both",
  "A company bank account",
];

/** The gates in the order in which a business meets them, and why each one is
    there. Said while the question is still open. */
export const gates = [
  {
    name: "Business",
    title: "It starts with what you sell.",
    text: "The processor approves every business itself, so nothing goes ahead of this.",
  },
  {
    name: "Country",
    title: "Then where your customers are.",
    text: "Every border changes the rules. We prepare one corridor at a time.",
  },
  {
    name: "Licence",
    title: "Then the right to operate.",
    text: "Where a licence is required, nothing starts without it, whatever the volume.",
  },
];

export function assess(
  trade: Trade,
  country: { name: string; stage: MarketStage } | null,
  licence: Licence,
): Fit {
  if (!country)
    return {
      verdict: "later",
      held: "country",
      title: "We do not work there.",
      text: "Ghana comes first, Peru is the next candidate and Tanzania is still being studied. You can tell us about another country, but we have no date for it.",
    };
  const { name, stage } = country;
  if (trade === "betting" && licence === "none")
    return {
      verdict: "no",
      held: "licence",
      title: "Not without the right to operate.",
      text: `If ${name} asks for a licence for what you do, nothing starts without it. If you believe none is needed, bring the rule that says so.`,
    };
  if (trade === "betting" && licence === "offshore")
    return {
      verdict: "no",
      held: "licence",
      title: "Not on an offshore licence alone.",
      text: `It does not show that you may take customers in ${name}. First we need to know what ${name} asks of you and whether a permitted route exists.`,
    };
  if (trade === "betting" && licence === "applied")
    return {
      verdict: "not_yet",
      held: "licence",
      title: "Not yet, but it is worth talking.",
      text: `Nothing can start before ${name} grants the licence. We can already go through what the processor will ask you for.`,
    };
  if (stage === "research_candidate")
    return {
      verdict: "later",
      held: "country",
      title: `${name} is still being studied.`,
      text: "The rules, the permissions and the partner are open questions. Your plans help us decide, but we cannot offer a date.",
    };
  if (stage === "expansion_candidate")
    return {
      verdict: "later",
      held: "country",
      title: `${name} comes after the first corridor.`,
      text: "Registration, payment roles and settlement have to be confirmed first. A conversation now helps us see what you need.",
    };
  if (trade === "betting")
    return {
      verdict: "talk",
      held: null,
      title: "Yes. Let’s talk.",
      text: `A business licensed in ${name} is the case we are preparing first. No route is live yet, and the processor approves every business itself.`,
    };
  return {
    verdict: "talk",
    held: null,
    title: "Perhaps. Let’s look at it together.",
    text: `${name} is our first corridor, and we are preparing it for licensed betting first. Your business needs its own check with us and with the processor.`,
  };
}

/** What the first line to us is about once the questions are answered. */
export function topicOf(
  trade: Trade,
  country: CountryId | undefined,
  licence: Licence,
): Pick<CtaContext, "about" | "in"> {
  if (!country) return { about: "elsewhere" };
  const about =
    trade === "betting" && licence === "applied"
      ? "betting-applied"
      : trade === "other"
        ? "payments"
        : trade;
  return { about, in: country };
}
