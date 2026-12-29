import type { CountryId, TalkTopic } from "@/contracts/content-model";
import { countries } from "@/lib/registry";

// The first message is already written when the visitor comes to send it. What
// it says follows from the page they come from, and they may change every word.

/** What the address of the contact page may ask for. */
export type Talk = { about: TalkTopic; in?: CountryId; lang?: "es" };

type Line = {
  /** Subject of an email. */
  subject: string;
  /** `place` is " in Ghana", or nothing. */
  text: (place: string) => string;
};

const english: Record<TalkTopic, Line> = {
  payments: {
    subject: "Payments",
    text: (place) =>
      place
        ? `We want to take payments${place}.`
        : "We would like to talk about payments.",
  },
  "pay-ins": {
    subject: "Pay-ins",
    text: (place) =>
      `We want to take payments${place || " through local methods"}.`,
  },
  payouts: {
    subject: "Payouts",
    text: (place) =>
      `We want to send payouts${place || " to wallets and bank accounts"}.`,
  },
  settlement: {
    subject: "Settlement",
    text: (place) => `We have a question about settlement${place}.`,
  },
  betting: {
    subject: "Betting payments",
    text: (place) =>
      `We run a licensed betting business and want to take payments${place}.`,
  },
  "betting-applied": {
    subject: "Betting payments",
    text: (place) =>
      `We have applied for a betting licence${place} and want to get ready.`,
  },
  digital: {
    subject: "Online payments",
    text: (place) => `We sell online and want to take payments${place}.`,
  },
  elsewhere: {
    subject: "Another country",
    text: () => "We need payments in a country that is not on your list.",
  },
  partner: {
    subject: "Working together",
    text: () => "We would like to work with you.",
  },
  integration: {
    subject: "Integration",
    text: () => "We have a question about the integration.",
  },
  papers: {
    subject: "Due diligence",
    text: () => "We are doing our due diligence. What can you show us?",
  },
  cost: {
    subject: "Costs",
    text: () => "We want to know what our payments would cost.",
  },
  trouble: {
    subject: "Stuck payments",
    text: () => "Our payments get stuck, and we want to know why.",
  },
  matching: {
    subject: "Reconciliation",
    text: () => "Our payments and our records do not match.",
  },
  question: {
    subject: "A question",
    text: () => "We have a question your guides do not answer.",
  },
};
/** For readers of a guide in Spanish. What is not here is said in English. */
const spanish: Partial<Record<TalkTopic, Line>> = {
  betting: {
    subject: "Pagos para apuestas",
    text: (place) =>
      `Somos un operador de apuestas autorizado y queremos recibir pagos${place}.`,
  },
};
const spanishPlaces: Record<CountryId, string> = {
  ghana: " en Ghana",
  peru: " en el Perú",
  tanzania: " en Tanzania",
};
export const topics = Object.keys(english) as TalkTopic[];

/** The words, their language and the subject for an email. */
export function firstLine({ about, in: country, lang }: Talk) {
  const own = lang === "es" ? spanish[about] : undefined;
  const name = countries.find((item) => item.id === country)?.name;
  const place = !name
    ? ""
    : own
      ? (spanishPlaces[country!] ?? "")
      : ` in ${name}`;
  const { subject, text } = own ?? english[about];
  return {
    lang: own ? "es" : "en",
    subject,
    text: `${own ? "Hola" : "Hello"}. ${text(place)}`,
  };
}

/** Takes from an address only what the site itself could have put there. */
export function readTalk(query: { get(name: string): string | null }): Talk {
  const [about, country, lang] = ["about", "in", "lang"].map((name) =>
    query.get(name),
  );
  return {
    about: topics.find((topic) => topic === about) ?? "payments",
    in: countries.find((item) => item.id === country)?.id,
    lang: lang === "es" ? "es" : undefined,
  };
}
