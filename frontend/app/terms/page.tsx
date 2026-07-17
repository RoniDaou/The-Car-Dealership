/** Public terms of use. */

import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return <section className="section shell legal-page"><span className="kicker">Terms</span><h1>Website terms of use.</h1><p>Inventory, pricing, payment estimates, rental estimates, specifications, and availability shown on this website are informational and may change before a written agreement is completed.</p><h2>No automatic transaction</h2><p>Submitting a form does not reserve a vehicle, approve a payment plan, confirm a rental, or create a sale. A transaction becomes binding only through the applicable signed agreement and confirmed payment terms.</p><h2>Accuracy</h2><p>We work to keep listings accurate, but vehicle information should be independently confirmed before purchase or rental. Images may be illustrative where clearly identified.</p><h2>Acceptable use</h2><p>Do not misuse the website, attempt unauthorized access, submit fraudulent information, or interfere with service availability.</p></section>;
}
