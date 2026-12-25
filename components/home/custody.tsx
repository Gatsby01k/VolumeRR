import Link from "next/link";
import { CustodyMap } from "../parts/custody-map";

export function Custody() {
  return (
    <section className="custody lime" data-rail="custody">
      <div className="wrap">
        <h2>
          <span>We run the signals.</span>{" "}
          <span>A licensed processor carries the money.</span>
        </h2>
        <CustodyMap />
        <div className="custody-text" data-rail="custody-text">
          <p>
            <strong>VolumeRail</strong> operates the merchant service: the API,
            instruction controls, status, reconciliation and investigations.
          </p>
          <p>
            <strong>A named, licensed local processor</strong> executes payments
            and holds merchant funds. You keep a direct claim on your money
            there.
          </p>
          <p>
            <strong>Today</strong> this arrangement is being established, and no
            route is live yet.{" "}
            <Link href="/trust">See how the roles are split</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
