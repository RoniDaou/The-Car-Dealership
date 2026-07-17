/** Client form that validates and submits a password reset token. */

"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { confirmPasswordReset } from "@/lib/auth";

type ResetPasswordFormProps = {
  uid: string;
  token: string;
};

export function ResetPasswordForm({ uid, token }: ResetPasswordFormProps) {
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password"));
    const confirmation = String(data.get("password_confirmation"));
    if (password !== confirmation) {
      setStatus("error");
      setMessage("The passwords do not match.");
      return;
    }

    setStatus("sending");
    setMessage("");
    try {
      const response = await confirmPasswordReset(uid, token, password);
      setStatus("success");
      setMessage(response.message);
    } catch (reason) {
      setStatus("error");
      setMessage(reason instanceof Error ? reason.message : "Unable to update the password.");
    }
  }

  if (!uid || !token) {
    return (
      <div className="account-auth-card">
        <h2>This reset link is incomplete.</h2>
        <p>Request a new password reset email from the account page.</p>
        <Link href="/account" className="button button--dark">Return to account</Link>
      </div>
    );
  }

  return (
    <div className="account-auth-card">
      <span className="kicker">Secure password reset</span>
      <h2>Choose a new password.</h2>
      {status === "success" ? (
        <>
          <p role="status" className="form-message form-message--success">{message}</p>
          <Link href="/account" className="button button--dark">Sign in</Link>
        </>
      ) : (
        <form className="account-form" onSubmit={submit}>
          <label>New password<input name="password" type="password" autoComplete="new-password" minLength={12} required /></label>
          <label>Confirm new password<input name="password_confirmation" type="password" autoComplete="new-password" minLength={12} required /></label>
          <button type="submit" className="button button--accent" disabled={status === "sending"}>{status === "sending" ? "Updating…" : "Update password"}</button>
          {message && <p role="alert" className="form-message form-message--error">{message}</p>}
        </form>
      )}
    </div>
  );
}
