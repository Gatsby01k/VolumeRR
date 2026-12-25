"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="plain-hero dark">
      <div className="wrap">
        <h1>A pause in the flow.</h1>
        <p className="lead">
          This page could not load. Your saved market choices are still in this
          session.
        </p>
        <button className="button" type="button" onClick={reset}>
          Try again
        </button>
      </div>
    </section>
  );
}
