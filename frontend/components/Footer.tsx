/** Global footer with company navigation and configurable contact details. */

import Link from "next/link";
import { BrandMark } from "./BrandMark";

export function Footer() {
  const email = process.env.CONTACT_EMAIL || "concierge@daou-motors.com";
  const phone = process.env.CONTACT_PHONE || "+961 1 000 000";
  const phoneHref = phone.replace(/[^+\d]/g, "");

  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div>
          <BrandMark inverted />
          <p className="footer-copy">Curated performance and luxury vehicles, delivered with transparent global service.</p>
        </div>
        <div>
          <h4>Explore</h4>
          <Link href="/">Home</Link>
          <Link href="/inventory">Inventory</Link>
          <Link href="/services">Services</Link>
          <Link href="/about">About</Link>
        </div>
        <div>
          <h4>Vehicle actions</h4>
          <Link href="/inventory">Test Drive</Link>
          <Link href="/inventory">Rental</Link>
          <Link href="/inventory">Buy</Link>
          <Link href="/inventory">Trade-In</Link>
        </div>
        <div>
          <h4>Global concierge</h4>
          <a href={`mailto:${email}`}>{email}</a>
          <a href={`tel:${phoneHref}`}>{phone}</a>
          <span>USD pricing · Worldwide inquiries</span>
        </div>
      </div>
      <div className="shell footer-bottom">
        <span>© {new Date().getFullYear()} Daou Motors. All rights reserved.</span>
        <span className="footer-legal"><Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link> · <Link href="/accessibility">Accessibility</Link></span>
      </div>
    </footer>
  );
}
