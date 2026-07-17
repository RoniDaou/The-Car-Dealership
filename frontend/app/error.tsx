/** App Router error boundary with a retry action. */

"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="section shell">
      <div className="empty-state" role="alert">
        <h1>We could not load this page.</h1>
        <p>The service may be temporarily unavailable. Please try again.</p>
        <button className="button button--dark" onClick={reset}>Try again</button>
      </div>
    </section>
  );
}
