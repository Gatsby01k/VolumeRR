"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Channel } from "@/lib/channels";
import { firstLine, readTalk } from "@/lib/domain/first-line";
import { parcelOf } from "@/lib/domain/talk";
import { usePreferences } from "../preferences";
import { Still } from "../still";
import { NARROW } from "../world/route";
import { RailStage } from "../world/stage";
import type { Signal } from "../world/world";
import { Direct } from "./direct";
import { TalkPhone } from "./phone";
import { talkRoute } from "./route";

/**
 * The line that the address asks for. The page is made once, for everybody,
 * with the general one on it. The right one is put in as soon as this runs,
 * and on the way from another page before anything is painted.
 */
function useAskedLine() {
  const [asked, setAsked] = useState("");
  useLayoutEffect(() => {
    const read = () => setAsked(window.location.search);
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  return firstLine(readTalk(new URLSearchParams(asked)));
}

/** The pause after a letter, as fingers make it. */
const beat = (letter: string) =>
  /[.,?!]/.test(letter) ? 210 : letter === " " ? 46 : 26;

/**
 * The first message, already written: one press opens it in the visitor's own
 * app. On the rail it is the parcel, with its first word printed on it.
 */
export function Talk({
  title,
  lead,
  channels,
}: {
  title: string;
  lead: string;
  channels: Channel[];
}) {
  const { reducedMotion } = usePreferences();
  const line = useAskedLine();
  /** The visitor's own words, once there are any. */
  const [own, setOwn] = useState<string | null>(null);
  const text = own ?? line.text;
  const [over, setOver] = useState<Channel | null>(null);
  const [signal, setSignal] = useState<Signal>("waiting");
  /** The line writes itself once the phone stands; null when it is there. */
  const [typed, setTyped] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (typed === null) return;
    if (typed >= text.length || reducedMotion) return setTyped(null);
    const next = setTimeout(
      () => setTyped(typed + 1),
      typed ? beat(text[typed - 1]) : 950,
    );
    return () => clearTimeout(next);
  }, [typed, text, reducedMotion]);
  const shown = typed === null ? text : text.slice(0, typed);

  const go = (channel: Channel) => {
    // The link itself opens the app; here the parcel leaves with a flash.
    setTyped(null);
    setOver(channel);
    setSignal("approved");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSignal("paid"), 620);
  };
  const back = () => {
    clearTimeout(timer.current);
    setOver(null);
    setSignal("waiting");
  };
  const [one, two, ...rest] = title.split(" ");
  return (
    <RailStage
      className="paper"
      route={talkRoute}
      zoom={1.3}
      label={parcelOf(shown)}
      signal={signal}
      onLive={() => {
        if (reducedMotion || window.innerWidth < NARROW) return;
        if (channels.length && own === null) setTyped(0);
      }}
    >
      <section className="talk" data-rail="talk">
        <div className="talk-inner wrap">
          <h1>
            <span>{one}</span> <span>{two}</span> <span>{rest.join(" ")}</span>
          </h1>
          {/* The band the rail runs through, with Manta's place over it. */}
          <div className="talk-pass" data-rail="talk-pass" aria-hidden="true">
            <i data-perch="0.4" />
            {/* Where she looks after a message that has just left. */}
            <i data-perch="-0.3" data-when="paid" />
            {/* Shown only where the rail cannot be drawn. */}
            <Still
              className="talk-flat"
              file="talk-flat"
              when={[["(max-width: 999px)", "talk-flat-s"]]}
              width="1920"
              height="1200"
              loading="lazy"
              decoding="async"
            />
          </div>
          <p className="lead talk-lead">{lead}</p>
          <div className="stand talk-stand" data-stand="0">
            <TalkPhone
              lang={line.lang}
              subject={line.subject}
              ready={line.text}
              text={text}
              shown={shown}
              channels={channels}
              over={over}
              onText={setOwn}
              onTouch={(busy) => {
                if (over) return;
                setTyped(null);
                setSignal(busy ? "approving" : "waiting");
              }}
              onGo={go}
              onBack={back}
            />
          </div>
          {channels.length > 0 && (
            <Direct
              channels={channels}
              message={{ text, subject: line.subject }}
            />
          )}
        </div>
      </section>
    </RailStage>
  );
}
