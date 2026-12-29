"use client";

import type { MouseEvent } from "react";
import { amountText } from "@/lib/simulation";
import { LocalTime } from "../local-time";
import { usePreferences } from "../preferences";
import { rideTo } from "./ride";
import { useVisit } from "./visit";

const zones = {
  ghana: "Africa/Accra",
  peru: "America/Lima",
  tanzania: "Africa/Dar_es_Salaam",
};

const endings = {
  approved: {
    mark: "m5 12.5 4.6 4.6L19.5 7",
    title: "Approved",
    text: "Your part is done. The payment is on its way.",
    follow: "Follow it",
  },
  declined: {
    mark: "M6.5 6.5l11 11m0-11-11 11",
    title: "Declined",
    text: "Nothing was taken from your wallet.",
    follow: "See what the store sees",
  },
  expired: {
    mark: "M12 6v6.4l4 2.4",
    title: "Request expired",
    text: "Nobody answered in time. The store does not know why.",
    follow: "See what the store sees",
  },
};

/** The customer's side. The engine lays this screen on the drawn phone. */
export function Phone() {
  const { market, till, payment, phone, choose, again } = useVisit();
  const { reducedMotion } = usePreferences();
  const ending = phone === "request" || phone === "pin" ? null : endings[phone];
  // The payment is already on its way down: the page goes after it.
  const follow = (event: MouseEvent) => {
    const side = document.getElementById("inside");
    if (!side || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const box = side.firstElementChild!.getBoundingClientRect(),
      spare = window.innerHeight - box.height;
    // In the middle of the window when it fits, or else from its top.
    const top = window.scrollY + box.top - Math.max(spare / 2, 28);
    rideTo(top, reducedMotion, () => side.focus({ preventScroll: true }));
  };
  return (
    <div className="phone" data-screen="" data-view={phone}>
      <div className="phone-bar" aria-hidden="true">
        <LocalTime zone={zones[market]} />
        <i />
      </div>
      <p className="phone-tag">Simulation</p>
      <p className="phone-kind">{till.prompt}</p>
      <div className="phone-body" aria-live="polite">
        {ending ? (
          <>
            <span className="phone-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d={ending.mark} />
              </svg>
            </span>
            <p className="phone-title">{ending.title}</p>
            <p className="phone-note">{ending.text}</p>
          </>
        ) : (
          <>
            <span className="phone-store" aria-hidden="true">
              D
            </span>
            <p className="phone-note">Demo Store asks for</p>
            <p className="phone-sum">
              <small>{payment.currency}</small>
              {amountText(payment.amount)}
            </p>
            <p className="phone-note">Reference {payment.reference}</p>
            <span className="phone-pin" data-on={phone === "pin"}>
              <i />
              <i />
              <i />
              <i />
              <span className="sr-only">
                {phone === "pin" ? "A made-up PIN is entered for you." : ""}
              </span>
            </span>
          </>
        )}
      </div>
      {ending ? (
        <div className="phone-keys">
          <a className="phone-go phone-follow" href="#inside" onClick={follow}>
            {ending.follow}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M12 5v13.5m0 0 5.8-5.8M12 18.5l-5.8-5.8" />
            </svg>
          </a>
          <button className="phone-again" onClick={again}>
            Answer again
          </button>
          <p className="phone-small">No money moves here.</p>
        </div>
      ) : (
        <div className="phone-keys" data-busy={phone === "pin"}>
          <button
            className="phone-go"
            onClick={() => choose("approve")}
            disabled={phone === "pin"}
          >
            {phone === "pin" ? "Checking" : till.approve}
          </button>
          <div>
            <button
              onClick={() => choose("decline")}
              disabled={phone === "pin"}
            >
              Decline
            </button>
            <button
              onClick={() => choose("silence")}
              disabled={phone === "pin"}
            >
              Don’t answer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
