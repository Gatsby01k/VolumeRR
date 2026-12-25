"use client";

import { useState } from "react";

/** A piece of code that can be taken along. */
export function CopyCode({ code }: { code: string }) {
  const [status, setStatus] = useState("Copy");
  return (
    <div className="code-specimen">
      <div className="code-head">
        <span>Example, not a published API</span>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setStatus("Copied");
            } catch {
              setStatus("Select the text to copy it");
            }
          }}
        >
          <span role="status">{status}</span>
        </button>
      </div>
      <pre tabIndex={0}>
        <code>{code}</code>
      </pre>
    </div>
  );
}
