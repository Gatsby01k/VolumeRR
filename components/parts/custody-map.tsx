/** Signals run on thin lines, money on the rail. They never share one. */
export function CustodyMap({ drawn = false }: { drawn?: boolean }) {
  return (
    <figure className="custody-map">
      <div aria-hidden="true">
        <svg viewBox="0 0 1200 420" preserveAspectRatio="none">
          <path d="M200 90H600M600 90V330M1000 90H600" />
          <path className="is-moving" d="M200 90H600M600 90V330M1000 90H600" />
        </svg>
        <span className="station">Your system</span>
        <span className="station is-us">VolumeRail</span>
        <span className="station">Your bank’s statement</span>
        <i className="custody-rail" data-rail="money" data-drawn={drawn} />
        <span className="station is-heavy">Your customer</span>
        <span className="station is-heavy is-holder">
          Licensed processor
          <small>Executes payments and holds the money</small>
        </span>
        <span className="station is-heavy">Your bank account</span>
      </div>
      <figcaption className="sr-only">
        Signals run between your system, VolumeRail, the licensed processor and
        your bank’s statement. Money runs from your customer to the licensed
        processor, and from the processor to your bank account. It never passes
        through VolumeRail.
      </figcaption>
    </figure>
  );
}
