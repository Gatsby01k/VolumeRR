import type { CtaContext } from "@/contracts/content-model";

/**
 * The address behind a button. To the contact page it carries what the first
 * line will be about: `/contact?about=payouts&in=peru`. Nothing is stored.
 */
export function talkHref({
  href,
  about,
  in: country,
  lang,
}: Omit<CtaContext, "label">) {
  const query = new URLSearchParams();
  if (about && about !== "payments") query.set("about", about);
  if (country) query.set("in", country);
  if (lang) query.set("lang", lang);
  return query.size ? `${href}?${query}` : href;
}

/** What is printed on the parcel: how the message begins, and its length. */
export function parcelOf(text: string) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  // Without the marks around it, and nothing but marks is no word to print.
  const first = words[0]?.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
  return {
    amount: first || "…",
    currency: `${words.length} ${words.length === 1 ? "word" : "words"}`,
  };
}
