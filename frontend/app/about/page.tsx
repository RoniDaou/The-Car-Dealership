/** Company profile and dealership values page. */

import type { Metadata } from "next";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faCarSide, faGlobe, faShieldHalved } from "@fortawesome/free-solid-svg-icons";

export const metadata: Metadata = {
  title: "About",
  description: "Learn how Daou Motors approaches vehicle curation, customer care, and vehicle-specific requests.",
};

export default function AboutPage() {
  return (
    <>
      <section className="page-hero page-hero--simple">
        <div className="shell">
          <span className="kicker">About Daou Motors</span>
          <h1>A dealership experience built around clarity.</h1>
          <p>We bring vehicle discovery, car-specific customer requests, and accountable follow-up into one coordinated experience.</p>
        </div>
      </section>
      <section className="section shell">
        <div className="section-heading section-heading--split">
          <div>
            <span className="kicker">How we work</span>
            <h2>Thoughtful vehicles. Visible next steps.</h2>
          </div>
          <p>Every listing is structured around the information a customer actually needs, while every submitted request is routed into a protected operational workflow for staff follow-up.</p>
        </div>
        <div className="service-grid">
          <article className="service-card">
            <FontAwesomeIcon icon={faCarSide} />
            <span>01</span>
            <h3>Curated inventory</h3>
            <p>Clear specifications, condition, pricing, availability, media, and comparison tools.</p>
          </article>
          <article className="service-card">
            <FontAwesomeIcon icon={faShieldHalved} />
            <span>02</span>
            <h3>Accountable service</h3>
            <p>Customer requests are recorded, protected, and visible to authorized staff through one operations workspace.</p>
          </article>
          <article className="service-card">
            <FontAwesomeIcon icon={faGlobe} />
            <span>03</span>
            <h3>Flexible support</h3>
            <p>Test drives, rentals, purchases, and trade-ins begin with a selected car and continue with personal follow-up.</p>
          </article>
        </div>
      </section>
      <section className="closing-cta">
        <div className="shell">
          <div><span className="kicker">Start a conversation</span><h2>Tell us what you are looking for.</h2></div>
          <Link href="/inventory" className="button button--light">Browse inventory <FontAwesomeIcon icon={faArrowRight} /></Link>
        </div>
      </section>
    </>
  );
}
