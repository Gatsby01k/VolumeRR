"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { EnquiryReceipt } from "@/contracts/content-model";
import { Manta, useBrief } from "./providers";

/** A message that has a reference, or an honest "nothing arrived". */
export function Receipt({
  initialReceipt,
}: {
  initialReceipt?: EnquiryReceipt | null;
}) {
  const { confirmReceipt } = useBrief();
  const [receipt, setReceipt] = useState<EnquiryReceipt | null>(
    initialReceipt || null,
  );
  const [loading, setLoading] = useState(initialReceipt === undefined);
  useEffect(() => {
    if (receipt?.kind === "accepted") confirmReceipt(receipt);
  }, [receipt, confirmReceipt]);
  useEffect(() => {
    const abort = new AbortController();
    fetch("/api/receipt", { cache: "no-store", signal: abort.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (data?.kind === "accepted") setReceipt(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
    return () => abort.abort();
  }, []);
  return (
    <section
      className={`scene receipt-page ${receipt ? "lime" : "dark"}`}
      data-has-still="false"
    >
      <div className="wrap">
        <h1>
          {loading
            ? "One moment."
            : receipt
              ? "We have your message."
              : "Nothing has arrived yet."}
        </h1>
        <div className="receipt-card paper">
          <Manta showcase className="receipt-manta" slot="receipt" />
          {loading ? (
            <p role="status">Looking for your message…</p>
          ) : receipt ? (
            <>
              <h2>Keep this reference.</h2>
              <p className="receipt-id">{receipt.receiptId}</p>
              <dl className="pairs">
                <div>
                  <dt>Received</dt>
                  <dd>
                    {new Date(receipt.acceptedAt).toLocaleString("en-GB", {
                      timeZone: "UTC",
                    })}{" "}
                    UTC
                  </dd>
                </div>
                <div>
                  <dt>If you write again</dt>
                  <dd>Name the reference, and we continue from there.</dd>
                </div>
              </dl>
              <Link className="button" href="/support">
                Follow up later
              </Link>
            </>
          ) : (
            <>
              <h2>There is no message to show.</h2>
              <p>
                We only say that a message arrived when it did. Your choices are
                still in the form.
              </p>
              <Link className="button" href="/contact">
                Back to the form
              </Link>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
