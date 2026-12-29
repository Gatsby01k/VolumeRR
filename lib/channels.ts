import list from "@/content/channels.json";

/**
 * Where a visitor writes to us: content/channels.json, best one first. The
 * site itself takes no messages. A press opens the visitor's own app with the
 * words already in it, and nothing goes out before they press send there.
 */
export type Channel = {
  kind: "whatsapp" | "telegram" | "email";
  /** As people read it: +233 20 000 0000, @name, name@example.com. */
  address: string;
};
export const channels = list as Channel[];

export const appName: Record<Channel["kind"], string> = {
  whatsapp: "WhatsApp",
  telegram: "Telegram",
  email: "Email",
};

/** Opens a conversation, with a message in it that is ready to be sent. */
export function linkTo(
  { kind, address }: Channel,
  message?: { text: string; subject: string },
) {
  const words = encodeURIComponent;
  if (!message?.text) message = undefined;
  if (kind === "email") {
    if (!message) return `mailto:${address}`;
    // Mail wants its line breaks in the long form.
    const body = message.text.replace(/\r?\n/g, "\r\n");
    return `mailto:${address}?subject=${words(message.subject)}&body=${words(body)}`;
  }
  const chat =
    kind === "whatsapp"
      ? `https://wa.me/${address.replace(/\D/g, "")}`
      : `https://t.me/${address.replace(/^@/, "")}`;
  return message ? `${chat}?text=${words(message.text)}` : chat;
}

/** What is wrong with an address, for `npm run validate`. */
export function fault({ kind, address }: Channel) {
  const right = {
    whatsapp: /^\+[1-9][\d ]{7,22}\d$/,
    telegram: /^@[a-zA-Z]\w{4,31}$/,
    email: /^[\w.+-]+@[a-z\d-]+(\.[a-z\d-]+)+$/i,
  }[kind];
  if (!right) return `"${kind}" is no channel the site knows`;
  return right.test(address) ? null : `"${address}" is no address for ${kind}`;
}
