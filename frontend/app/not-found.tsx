/** Friendly fallback for unknown storefront routes. */

import Link from "next/link";

export default function NotFound() {
  return (
    <section className="section shell">
      <div className="empty-state">
        <h1>Page not found.</h1>
        <p>The page may have moved, or the vehicle is no longer listed.</p>
        <Link href="/inventory" className="button button--dark">Browse inventory</Link>
      </div>
    </section>
  );
}
