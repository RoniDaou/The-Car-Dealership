/** Client form that confirms a signed email verification token. */

"use client";

import { useState } from "react";
import Link from "next/link";
import { verifyCustomerEmail } from "@/lib/auth";

type VerifyEmailFormProps = { token: string };

export function VerifyEmailForm({ token }: VerifyEmailFormProps) {
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function verify() {
    if (!token) return;
    setStatus("sending");
    setMessage("");
    try {
      const response = await verifyCustomerEmail(token);
      setStatus("success");
      setMessage(response.message);
    } catch (reason) {
      setStatus("error");
      setMessage(reason instanceof Error ? reason.message : "Unable to verify the email.");
    }
  }

  if (!token) {
    return (
      <div className="account-auth-card">
        <h2>This verification link is incomplete.</h2>
        <p>Request a new verification email from the account page.</p>
        <Link href="/account" className="button button--dark">Return to account</Link>
      </div>
    );
  }

  return (
    <div className="account-auth-card">
      <span className="kicker">Email ownership</span>
      <h2>Confirm your email address.</h2>
      <p>Verification activates customer sign-in for this address.</p>
      {status === "success" ? (
        <>
          <p role="status" className="form-message form-message--success">{message}</p>
          <Link href="/account" className="button button--dark">Continue to sign in</Link>
        </>
      ) : (
        <>
          <button type="button" className="button button--accent" onClick={verify} disabled={status === "sending"}>
            {status === "sending" ? "Verifying…" : "Verify email"}
          </button>
          {message && <p role="alert" className="form-message form-message--error">{message}</p>}
        </>
      )}
    </div>
  );
}
