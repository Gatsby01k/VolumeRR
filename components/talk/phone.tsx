"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { appName, linkTo, type Channel } from "@/lib/channels";
import { copyNow } from "@/lib/copy-now";
import { LocalTime } from "../local-time";

/** Long enough for a few sentences, and it still fits into every link. */
const MOST = 400;

const words: Record<Channel["kind"], { go: string; over: string }> = {
  whatsapp: { go: "Continue in WhatsApp", over: "Over to WhatsApp." },
  telegram: { go: "Continue in Telegram", over: "Over to Telegram." },
  email: { go: "Continue by email", over: "Over to your mail." },
};
const marks = {
  over: "M7 17 17.5 6.5M8.6 6.2h9.2v9.2",
  soon: "M12 6v6.4l4 2.4",
};

/** An app opens beside this page, a mail program over it. */
const away = (kind: Channel["kind"]) =>
  kind === "email" ? {} : { target: "_blank", rel: "noopener noreferrer" };

/** The visitor's side of the first message: read it, change it, send it. */
export function TalkPhone({
  ready,
  text,
  shown,
  lang,
  subject,
  channels,
  over,
  onText,
  onTouch,
  onGo,
  onBack,
}: {
  /** The words that were written for the visitor. */
  ready: string;
  text: string;
  /** As much of it as has been written so far while the page opens. */
  shown: string;
  lang: string;
  subject: string;
  channels: Channel[];
  /** The app that has the message now. */
  over: Channel | null;
  onText: (text: string) => void;
  /** Somebody is at work on the words. */
  onTouch: (busy: boolean) => void;
  onGo: (channel: Channel) => void;
  onBack: () => void;
}) {
  const [awake, setAwake] = useState(false);
  /** Whether an app that drops the words finds them on the clipboard. */
  const [copied, setCopied] = useState(true);
  const field = useRef<HTMLTextAreaElement>(null),
    title = useRef<HTMLParagraphElement>(null),
    main = useRef<HTMLAnchorElement>(null);
  const was = useRef(over);
  useEffect(() => setAwake(true), []);
  // What was pressed has gone from the screen: the reader's place goes along.
  useEffect(() => {
    if (was.current === over) return;
    was.current = over;
    (over ? title : field).current?.focus({ preventScroll: true });
  }, [over]);

  const [first, ...others] = channels;
  const message = { text: text.trim(), subject };
  const take = ({ direct }: Channel) => {
    if (direct && message.text) void copyNow(message.text).then(setCopied);
  };
  const go = (channel: Channel) => {
    take(channel);
    onGo(channel);
  };
  const send = (event: KeyboardEvent) => {
    if (event.key !== "Enter" || event.shiftKey) return;
    if (event.nativeEvent.isComposing) return;
    event.preventDefault();
    main.current?.click();
  };
  const view = !first ? "soon" : over ? "over" : "line";
  return (
    <div
      className="phone talk-phone"
      data-screen=""
      data-view={view}
      role="group"
      aria-label="Your message"
    >
      <div className="phone-bar" aria-hidden="true">
        <LocalTime />
        <i />
      </div>
      <p className="phone-tag">New message</p>
      <p className="phone-kind">To VolumeRail</p>
      {view === "line" ? (
        <>
          <div className="phone-body">
            <label className="say">
              <span className="sr-only">Your line</span>
              <span className="say-size" lang={lang} aria-hidden="true">
                {shown}
                {/* The mark never starts a line of its own. */}
                {"\u2060"}
                <i />
              </span>
              <textarea
                ref={field}
                lang={lang}
                rows={1}
                maxLength={MOST}
                value={shown}
                readOnly={!awake}
                placeholder={text ? "" : "Say it your way."}
                enterKeyHint="send"
                onChange={(event) => onText(event.target.value)}
                onFocus={(event) => {
                  // A browser shows the end of the text, and may leave the
                  // rest of the field under the header.
                  event.target.scrollIntoView({ block: "nearest" });
                  onTouch(true);
                }}
                onBlur={() => onTouch(false)}
                onKeyDown={send}
              />
            </label>
            <p className="phone-note">
              {!text.trim()
                ? "A few words will do."
                : text === ready
                  ? "Written for you. Make it yours."
                  : "Your own words. Even better."}
            </p>
          </div>
          <div className="phone-keys">
            <a
              ref={main}
              className="phone-go"
              href={linkTo(first, message)}
              {...away(first.kind)}
              onClick={() => go(first)}
            >
              {words[first.kind].go}
            </a>
            {others.length > 0 && (
              <div>
                {others.map((channel) => (
                  <a
                    key={channel.kind}
                    href={linkTo(channel, message)}
                    {...away(channel.kind)}
                    onClick={() => go(channel)}
                  >
                    {appName[channel.kind]}
                  </a>
                ))}
              </div>
            )}
            <p className="phone-small">
              {channels.some(({ direct }) => direct) ? (
                <>
                  <span>We copy</span>
                  {/* It takes a script to copy. */}
                  <noscript>Copy</noscript> your line. Paste it in Telegram.
                </>
              ) : (
                "It goes out when you press send there."
              )}
            </p>
          </div>
        </>
      ) : (
        <>
          <div className="phone-body">
            <span className="phone-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d={marks[view]} />
              </svg>
            </span>
            <p className="phone-title" ref={title} tabIndex={-1}>
              {over ? words[over.kind].over : "Opening soon."}
            </p>
            <p className="phone-note">
              {!over
                ? "Our address will stand right here."
                : !message.text
                  ? "Nothing is written yet. A few words will do."
                  : !over.direct
                    ? "Your line is waiting there. Press send, and it is ours to answer."
                    : copied
                      ? "Your line is copied. Paste it there, press send, and it is ours to answer."
                      : "Your line could not be copied. Go back, copy it, and paste it there."}
            </p>
          </div>
          <div className="phone-keys">
            {over ? (
              <>
                <a
                  className="phone-go"
                  href={linkTo(over, message)}
                  {...away(over.kind)}
                  onClick={() => take(over)}
                >
                  Open it again
                </a>
                <button type="button" className="phone-again" onClick={onBack}>
                  Back to the line
                </button>
                <p className="phone-small">
                  Nothing opened? Copy the address on this page.
                </p>
              </>
            ) : (
              <Link className="phone-go" href="/">
                Try a payment
              </Link>
            )}
          </div>
        </>
      )}
    </div>
  );
}
