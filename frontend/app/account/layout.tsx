/** Metadata boundary shared by customer account routes. */

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Customer account",
  robots: { index: false, follow: false },
};

export default function AccountLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
