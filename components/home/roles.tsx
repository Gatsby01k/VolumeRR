import Link from "next/link";
import { RolesDiagram } from "../roles-diagram";

export function Roles() {
  return (
    <section className="roles section lime">
      <div className="wrap">
        <h2 className="roles-title">
          <span>We run the signals.</span>{" "}
          <strong>A licensed processor carries the money.</strong>
        </h2>
      </div>
      <RolesDiagram />
      <div className="wrap roles-text">
        <p>
          VolumeRail operates the merchant service: API, instruction controls,
          status, reconciliation and investigations.
        </p>
        <p>
          A named, licensed local processor executes payments and holds merchant
          funds. You keep a direct claim on your money at that processor.
        </p>
        <p>
          This arrangement is being established, and no route is live yet.{" "}
          <Link href="/trust">Read how the roles are split</Link>
        </p>
      </div>
    </section>
  );
}
