/** Premium landing page introducing inventory and vehicle-specific actions. */

import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faCalendarCheck,
  faCarSide,
  faKey,
  faRotate,
  faShieldHalved,
} from "@fortawesome/free-solid-svg-icons";
import { getStats, getVehiclePage } from "@/lib/api";
import { VehicleCard } from "@/components/VehicleCard";
import { InteractiveShowcase } from "@/components/InteractiveShowcase";
import { HeroSearch } from "@/components/HeroSearch";

export default async function HomePage() {
  const [featuredPage, stats] = await Promise.all([
    getVehiclePage({ featured: true, page_size: 4 }),
    getStats(),
  ]);
  const fallbackPage = featuredPage.results.length
    ? featuredPage
    : await getVehiclePage({ page_size: 4 });
  const featured = fallbackPage.results;
  const showcaseVehicle = featured[0];
  const heroBackground = showcaseVehicle?.hero_image_url
    ? `linear-gradient(90deg, rgba(4,6,9,.92) 0%, rgba(4,6,9,.58) 48%, rgba(4,6,9,.16) 100%), url('${showcaseVehicle.hero_image_url}'), url('/daou-fallback.svg')`
    : "linear-gradient(90deg, rgba(4,6,9,.92), rgba(4,6,9,.45)), url('/daou-fallback.svg')";

  return (
    <>
      <section className="hero" style={{ backgroundImage: heroBackground }}>
        <div className="shell hero__content">
          <span className="hero__eyebrow">Curated globally. Delivered personally.</span>
          <h1>Exceptional vehicles.<br />A more considered way to own.</h1>
          <p>Browse every listing without an account. Sign in only when you are ready to request a car-specific action.</p>
          <div className="hero__actions">
            <Link href="/inventory" className="button button--light">Explore inventory <FontAwesomeIcon icon={faArrowRight} /></Link>
            <Link href="/services" className="text-link text-link--light">See how it works</Link>
          </div>
          <HeroSearch />
        </div>
        <div className="hero__scroll">Scroll to discover <span /></div>
      </section>

      <section className="stat-band">
        <div className="shell stat-band__grid">
          <div><strong>{stats.total || 0}+</strong><span>Curated vehicles</span></div>
          <div><strong>{stats.makes || 0}</strong><span>Premium marques</span></div>
          <div><strong>Global</strong><span>Delivery support</span></div>
          <div><strong>{stats.approved_reviews || 0}</strong><span>Published client reviews</span></div>
        </div>
      </section>

      <section className="section shell">
        <div className="section-heading section-heading--split">
          <div><span className="kicker">Featured inventory</span><h2>Selected for character,<br />condition, and provenance.</h2></div>
          <Link href="/inventory" className="text-link">View all inventory <FontAwesomeIcon icon={faArrowRight} /></Link>
        </div>
        {featured.length ? (
          <div className="vehicle-grid">{featured.map((vehicle) => <VehicleCard key={vehicle.slug} vehicle={vehicle} />)}</div>
        ) : (
          <div className="empty-state"><h3>Inventory is being prepared.</h3><p>New listings can be published from the staff administration workspace.</p><Link href="/inventory" className="button button--dark">Browse inventory</Link></div>
        )}
      </section>

      {showcaseVehicle && <section className="section section--dark"><div className="shell"><InteractiveShowcase vehicle={showcaseVehicle} /></div></section>}

      <section className="section shell">
        <div className="section-heading centered">
          <span className="kicker">Choose the car first</span>
          <h2>Four clear next steps.</h2>
          <p>Open a vehicle, review its details, then choose exactly one action tied to that car.</p>
        </div>
        <div className="service-grid">
          <Link href="/inventory" className="service-card"><FontAwesomeIcon icon={faCalendarCheck} /><span>01</span><h3>Test Drive</h3><p>Select the exact car you want to experience, then request your preferred date and time.</p><b>Select a car <FontAwesomeIcon icon={faArrowRight} /></b></Link>
          <Link href="/inventory" className="service-card"><FontAwesomeIcon icon={faKey} /><span>02</span><h3>Rental</h3><p>Browse vehicles marked as rentable, open one listing, and request pickup and return dates.</p><b>Find a rental <FontAwesomeIcon icon={faArrowRight} /></b></Link>
          <Link href="/inventory" className="service-card"><FontAwesomeIcon icon={faCarSide} /><span>03</span><h3>Buy</h3><p>Choose a vehicle first, then submit a cash purchase or monthly payment-plan request.</p><b>Choose a vehicle <FontAwesomeIcon icon={faArrowRight} /></b></Link>
          <Link href="/inventory" className="service-card"><FontAwesomeIcon icon={faRotate} /><span>04</span><h3>Trade-In</h3><p>Select the car you want to buy, then provide the details of the vehicle you plan to trade.</p><b>Start with inventory <FontAwesomeIcon icon={faArrowRight} /></b></Link>
        </div>
      </section>

      <section className="editorial-banner">
        <div className="editorial-banner__image" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1800&q=88'), url('/daou-fallback.svg')" }} />
        <div className="editorial-banner__content">
          <FontAwesomeIcon icon={faShieldHalved} />
          <span className="kicker">Daou assurance</span>
          <h2>Confidence, built into every decision.</h2>
          <p>Every vehicle is presented with clear condition information, structured records, and a specialist who remains accountable throughout the journey.</p>
          <Link href="/services" className="button button--dark">Explore our process</Link>
        </div>
      </section>

      <section className="section shell testimonial-section">
        <div className="section-heading"><span className="kicker">A documented process</span><h2>Professional without feeling impersonal.</h2></div>
        <div className="testimonial-card">
          <blockquote>Clear vehicle information, a named point of contact, and visible next steps from the first inquiry onward.</blockquote>
          <div><strong>Daou service standard</strong><span>Built for accountable customer care</span></div>
        </div>
      </section>

      <section className="closing-cta">
        <div className="shell"><div><span className="kicker">Your next vehicle starts here</span><h2>Choose the car that fits your plan.</h2></div><Link href="/inventory" className="button button--light">Browse all cars <FontAwesomeIcon icon={faArrowRight} /></Link></div>
      </section>
    </>
  );
}
