import { ContextLink } from "../providers";
import { Still } from "../still";
import { FilmLink } from "./cinema";
import { Phone } from "./phone";

export function Hero() {
  return (
    <section className="hero dark" data-rail="hero">
      {/* Shown only where the rail cannot be drawn. */}
      <Still
        className="hero-flat"
        file="hero-flat"
        when={[
          ["(max-width: 599px)", "hero-flat-s"],
          ["(max-width: 999px)", "hero-flat-m"],
          ["(min-aspect-ratio: 17/10)", "hero-flat-low"],
        ]}
        width="1920"
        height="1200"
        loading="lazy"
        decoding="async"
      />
      <div className="hero-inner wrap">
        <h1>
          <span data-rail="move">Move</span>{" "}
          <span data-rail="value">value.</span>{" "}
          <span data-rail="open">Open</span>{" "}
          <span data-rail="markets-word">markets.</span>
        </h1>
        <div className="hero-foot" data-rail="hero-foot">
          <p>
            Pay-ins, payouts and settlement through local payment methods.
            Answer the payment on the phone and follow it, or{" "}
            <FilmLink className="hero-film">watch the film</FilmLink>.
          </p>
          <ContextLink cta={{ label: "Discuss your flow", href: "/contact" }} />
          {/* Where she looks after a payment that has just left. */}
          <i
            className="hero-exit"
            data-perch="0.35"
            data-when="paid"
            aria-hidden="true"
          />
        </div>
        <i className="hero-perch" data-perch="0" aria-hidden="true" />
        <div
          className="stand hero-stand"
          data-stand="-1"
          data-rail="hero-phone"
        >
          <Phone />
        </div>
      </div>
    </section>
  );
}
