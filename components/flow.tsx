"use client";

import { useState } from "react";

export function CopyCode({ code }: { code: string }) {
  const [status, setStatus] = useState("Copy");
  return (
    <div className="code-specimen">
      <div className="code-head">
        <span>Conceptual example</span>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setStatus("Copied");
            } catch {
              setStatus("Select text to copy");
            }
          }}
        >
          <span role="status">{status}</span>
        </button>
      </div>
      <pre tabIndex={0}>
        <code>{code}</code>
      </pre>
      <p className="small muted">
        Planning guidance. The actual integration contract defines fields and
        events.
      </p>
    </div>
  );
}
