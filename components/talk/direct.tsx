"use client";

import { Fragment, useDeferredValue, useMemo, useState } from "react";
import { appName, linkTo, type Channel } from "@/lib/channels";
import { qr, qrPath } from "@/lib/qr";

/** An address to press or to take along. */
function Address({ channel }: { channel: Channel }) {
  const [state, setState] = useState("Copy");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(channel.address);
      setState("Copied");
    } catch {
      setState("Select it");
    }
  };
  return (
    <li>
      <span>{appName[channel.kind]}</span>
      <a href={linkTo(channel)}>
        {/* A long one is broken where a reader would break it. */}
        {channel.address.split(/(?<=.@)/).map((part, i) => (
          <Fragment key={part}>
            {i > 0 && <wbr />}
            {part}
          </Fragment>
        ))}
      </a>
      <button type="button" className="text-button" onClick={copy}>
        {state}
        <span className="sr-only">
          {" "}
          the address for {appName[channel.kind]}
        </span>
      </button>
      {/* Beside the button: inside, it would be missing from its name. */}
      <span className="sr-only" role="status">
        {state === "Copy" ? "" : state}
      </span>
    </li>
  );
}

/** The ways around the button: another device, or the address by itself. */
export function Direct({
  channels,
  message,
}: {
  channels: Channel[];
  message: { text: string; subject: string };
}) {
  const [first] = channels;
  const text = useDeferredValue(message.text.trim());
  const { subject } = message;
  // The line comes along as long as the picture stays easy to read, and as
  // long as the app takes it.
  const [grid, whole] = useMemo(() => {
    const full = qr(linkTo(first, { text, subject }));
    return [full ?? qr(linkTo(first))!, !!full && !!text && !first.direct];
  }, [first, text, subject]);
  const size = grid.length;
  return (
    <div className="talk-direct">
      <svg
        className="talk-code"
        viewBox={`-2 -2 ${size + 4} ${size + 4}`}
        shapeRendering="crispEdges"
        role="img"
        aria-label={`QR code: opens ${appName[first.kind]} on a phone`}
      >
        <path d={qrPath(grid)} fill="currentColor" />
      </svg>
      <div>
        <p className="talk-hint">
          <b>Phone at hand?</b>{" "}
          {whole ? "Point it here. The line comes along." : "Point it here."}
        </p>
        <ul>
          {channels.map((channel) => (
            <Address key={channel.kind} channel={channel} />
          ))}
        </ul>
      </div>
    </div>
  );
}
