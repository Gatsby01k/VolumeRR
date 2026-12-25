import Link from "next/link";
import { OpenWater } from "../open-water";

export function NotFoundPage() {
  return (
    <section className="not-found paper">
      <OpenWater />
      <div className="wrap">
        <h1>
          <span className="shout">Find your flow.</span>
        </h1>
        <p className="lead">
          This page could not be found. Your next step can still be clear.
        </p>
        <div className="actions">
          <Link className="button" href="/markets">
            Explore markets
          </Link>
          <Link className="link-line" href="/">
            Back to home
          </Link>
        </div>
      </div>
    </section>
  );
}
