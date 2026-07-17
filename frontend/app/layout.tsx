/** Root application shell with typography, metadata, navigation, and footer. */

import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { siteUrl } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Daou Motors", template: "%s | Daou Motors" },
  description: "A premium global dealership for vehicle sales, rentals, test drives, purchases, and trade-ins.",
  openGraph: {
    type: "website",
    siteName: "Daou Motors",
    title: "Daou Motors",
    description: "Premium vehicle sales, rentals, test drives, purchases, and trade-ins with personal support.",
    url: "/",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
