/** Accessibility commitment and support information. */

import type { Metadata } from "next";

export const metadata: Metadata = { title: "Accessibility" };

export default function AccessibilityPage() {
  return <section className="section shell legal-page"><span className="kicker">Accessibility</span><h1>A usable experience for everyone.</h1><p>Daou Motors aims to provide a website that can be navigated with a keyboard, understood by assistive technology, and used across common screen sizes.</p><p>We review labels, focus states, text alternatives, contrast, and responsive behavior as the product changes. Please contact our concierge team if any part of the website creates a barrier, and include the page and device you were using.</p></section>;
}
