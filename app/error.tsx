"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="scene lost dark" data-has-still="false">
      <div className="wrap">
        <h1>Something broke on our side.</h1>
        <p className="lead">
          This page did not load. What you chose in your brief is still there.
        </p>
        <button className="button" type="button" onClick={reset}>
          Try again
        </button>
      </div>
    </section>
  );
}
