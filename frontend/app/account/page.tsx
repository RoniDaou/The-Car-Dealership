/** Customer account page coordinating session state and account forms. */

"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AccountAccess, AccountMode } from "./components/AccountAccess";
import { AccountDashboard } from "./components/AccountDashboard";
import { ApiError } from "@/lib/api";
import {
  CustomerActivity,
  CustomerProfile,
  getCustomerActivity,
  getCustomerProfile,
  loginCustomer,
  logoutCustomer,
  registerCustomer,
  requestPasswordReset,
} from "@/lib/auth";

export default function AccountPage() {
  const router = useRouter();
  const [nextPath, setNextPath] = useState("");
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [mode, setMode] = useState<AccountMode>("login");
  const [activity, setActivity] = useState<CustomerActivity[]>([]);
  const [initializing, setInitializing] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const requestedMode = params.get("mode");
    const requestedNext = params.get("next") || "";
    const safeNext =
      requestedNext.startsWith("/") && !requestedNext.startsWith("//")
        ? requestedNext
        : "";
    queueMicrotask(() => {
      if (!active) return;
      if (requestedMode === "register" || requestedMode === "login")
        setMode(requestedMode);
      setNextPath(safeNext);
    });

    getCustomerProfile()
      .then(async (currentProfile) => {
        if (!active) return;
        setProfile(currentProfile);
        const response = await getCustomerActivity();
        if (active) {
          setActivity(response.items);
          if (safeNext) router.replace(safeNext);
        }
      })
      .catch((reason: unknown) => {
        if (
          active &&
          (!(reason instanceof ApiError) || reason.status !== 401)
        ) {
          setError(
            "The account service is temporarily unavailable. Please try again.",
          );
        }
      })
      .finally(() => {
        if (active) setInitializing(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  function selectMode(nextMode: AccountMode) {
    setMode(nextMode);
    setError("");
    setMessage("");
  }

  function beginRequest() {
    setError("");
    setMessage("");
    setBusy(true);
  }

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    beginRequest();
    const data = new FormData(event.currentTarget);
    try {
      await loginCustomer(
        String(data.get("username")),
        String(data.get("password")),
      );
      setProfile(await getCustomerProfile());
      setActivity((await getCustomerActivity()).items);

      window.dispatchEvent(new Event("daou-auth-changed"));

      if (nextPath) router.replace(nextPath);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  async function submitRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    beginRequest();
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form).entries()) as Record<
      string,
      string
    >;
    try {
      const response = await registerCustomer(payload);
      setMessage(response.message);
      setMode("login");
      form.reset();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to create the account.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function submitEmailRequest(
    event: FormEvent<HTMLFormElement>,
    request: (email: string) => Promise<{ message: string }>,
    fallbackMessage: string,
  ) {
    event.preventDefault();
    beginRequest();
    const form = event.currentTarget;
    try {
      const response = await request(String(new FormData(form).get("email")));
      setMessage(response.message);
      form.reset();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : fallbackMessage);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setError("");

    try {
      await logoutCustomer();

      setProfile(null);
      setActivity([]);
      window.dispatchEvent(new Event("daou-auth-changed"));
      setMessage("You have been signed out.");

      router.replace("/account?mode=login");
      router.refresh();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to sign out securely. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <section className="page-hero page-hero--simple">
        <div className="shell">
          <span className="kicker">Private customer area</span>
          <h1>Your Daou account.</h1>
          <p>
            Access your profile, private request history, favorites, and saved
            vehicle comparisons from your account.
          </p>
        </div>
      </section>

      <section className="section shell account-layout">
        {!initializing && profile && error && (
          <p role="alert" className="form-message form-message--error">
            {error}
          </p>
        )}
        {initializing ? (
          <div className="account-loading">Checking your secure session…</div>
        ) : profile ? (
          <AccountDashboard
            profile={profile}
            activity={activity}
            busy={busy}
            onSignOut={signOut}
          />
        ) : (
          <AccountAccess
            mode={mode}
            busy={busy}
            message={message}
            error={error}
            onModeChange={selectMode}
            onLogin={submitLogin}
            onRegister={submitRegistration}
            onPasswordReset={(event) =>
              submitEmailRequest(
                event,
                requestPasswordReset,
                "Unable to request a password reset.",
              )
            }
          />
        )}
      </section>
    </>
  );
}
