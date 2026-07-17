/** Server-rendered email verification route. */

import type { Metadata } from "next";
import { VerifyEmailForm } from "./VerifyEmailForm";

export const metadata: Metadata = { title: "Verify email" };

type VerifyPageProps = {
  searchParams: Promise<{ token?: string }>;
};

export default async function VerifyEmailPage({ searchParams }: VerifyPageProps) {
  const { token = "" } = await searchParams;
  return (
    <>
      <section className="page-hero page-hero--simple">
        <div className="shell">
          <span className="kicker">Customer security</span>
          <h1>Verify your email.</h1>
        </div>
      </section>
      <section className="section shell account-reset-layout">
        <VerifyEmailForm token={token} />
      </section>
    </>
  );
}
