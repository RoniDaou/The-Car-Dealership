/** Public privacy notice. */

import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return <section className="section shell legal-page"><span className="kicker">Privacy</span><h1>How we handle your information.</h1><p>We collect the contact and vehicle details you submit so our team can answer inquiries and process car-specific Test Drive, Rental, Buy, or Trade-In requests.</p><h2>What we keep</h2><p>Submitted details, account information, and operational records are kept only for legitimate business, legal, security, and customer-service purposes. Access is limited to authorized personnel and service providers.</p><h2>Your choices</h2><p>You may ask to access, correct, or delete eligible personal information by contacting our concierge team. Some records may need to be retained where required by law or an active transaction.</p><h2>Cookies</h2><p>We use essential cookies for security, CSRF protection, staff administration, and signed-in customer sessions. We do not include advertising trackers in this codebase.</p><h2>Security</h2><p>We use access controls, encrypted transport, secure cookies, logging, backups, and database protections appropriate to the service. No online system can guarantee absolute security.</p></section>;
}
