"use client";

import { amountText } from "@/lib/simulation";
import { LocalTime } from "../local-time";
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
    text: "Your part is done. The store still waits for the confirmation.",
  },
  declined: {
    mark: "M6.5 6.5l11 11m0-11-11 11",
    title: "Declined",
    text: "Nothing was taken from your wallet.",
  },
  expired: {
    mark: "M12 6v6.4l4 2.4",
    title: "Request expired",
    text: "Nobody answered in time. The store does not know why.",
  },
};

/** The customer's side. The engine lays this screen on the drawn phone. */
export function Phone() {
  const { market, till, payment, phone, choose, again } = useVisit();
  const ending = phone === "request" || phone === "pin" ? null : endings[phone];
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
          <button className="phone-go" onClick={again}>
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
