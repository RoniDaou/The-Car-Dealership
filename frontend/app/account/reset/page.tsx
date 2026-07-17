/** Server-rendered password reset route. */

import type { Metadata } from "next";
import { ResetPasswordForm } from "./ResetPasswordForm";

export const metadata: Metadata = { title: "Reset password" };

type ResetPageProps = {
  searchParams: Promise<{ uid?: string; token?: string }>;
};

export default async function ResetPasswordPage({ searchParams }: ResetPageProps) {
  const { uid = "", token = "" } = await searchParams;
  return (
    <>
      <section className="page-hero page-hero--simple">
        <div className="shell">
          <span className="kicker">Customer security</span>
          <h1>Reset your password.</h1>
        </div>
      </section>
      <section className="section shell account-reset-layout">
        <ResetPasswordForm uid={uid} token={token} />
      </section>
    </>
  );
}
