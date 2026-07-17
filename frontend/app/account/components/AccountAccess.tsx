/** Login, registration, verification, and password-recovery forms. */

import { FormEvent } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleCheck } from "@fortawesome/free-solid-svg-icons";

export type AccountMode = "login" | "register" | "forgot";

interface AccountAccessProps {
  mode: AccountMode;
  busy: boolean;
  message: string;
  error: string;
  onModeChange: (mode: AccountMode) => void;
  onLogin: (event: FormEvent<HTMLFormElement>) => void;
  onRegister: (event: FormEvent<HTMLFormElement>) => void;
  onPasswordReset: (event: FormEvent<HTMLFormElement>) => void;
}

export function AccountAccess({
  mode,
  busy,
  message,
  error,
  onModeChange,
  onLogin,
  onRegister,
  onPasswordReset,
}: AccountAccessProps) {
  return (
    <div className="account-auth-grid">
      <div className="account-auth-copy">
        <span className="kicker">A more connected experience</span>
        <h2>One account for every dealership conversation.</h2>
        <p>
          Create a customer profile so requests submitted while signed in stay
          connected to a private activity timeline.
        </p>
        <div className="account-benefits">
          <span>
            <FontAwesomeIcon icon={faCircleCheck} /> Secure cookie
            authentication
          </span>
          <span>
            <FontAwesomeIcon icon={faCircleCheck} /> Global customer profile
          </span>
          <span>
            <FontAwesomeIcon icon={faCircleCheck} /> Private request activity
          </span>
        </div>
      </div>

      <div className="account-auth-card">
        {mode !== "forgot" && (
          <div
            className="account-auth-tabs"
            role="tablist"
            aria-label="Account access"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={mode === "login" ? "is-active" : ""}
              onClick={() => onModeChange("login")}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              className={mode === "register" ? "is-active" : ""}
              onClick={() => onModeChange("register")}
            >
              Create account
            </button>
          </div>
        )}

        {mode === "login" && (
          <form onSubmit={onLogin} className="account-form">
            <label>
              Username
              <input name="username" autoComplete="username" required />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </label>
            <button
              type="submit"
              className="button button--accent"
              disabled={busy}
            >
              {busy ? "Signing in…" : "Sign in"}
            </button>
            <button
              type="button"
              className="account-inline-link"
              onClick={() => onModeChange("forgot")}
            >
              Forgot your password?
            </button>
          </form>
        )}

        {mode === "register" && (
          <form onSubmit={onRegister} className="account-form">
            <div className="form-grid form-grid--two">
              <label>
                First name
                <input name="first_name" autoComplete="given-name" />
              </label>
              <label>
                Last name
                <input name="last_name" autoComplete="family-name" />
              </label>
            </div>
            <label>
              Username
              <input name="username" autoComplete="username" required />
            </label>
            <label>
              Email
              <input name="email" type="email" autoComplete="email" required />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                required
              />
            </label>
            <button
              type="submit"
              className="button button--accent"
              disabled={busy}
            >
              {busy ? "Creating account…" : "Create account"}
            </button>
          </form>
        )}

        {mode === "forgot" && (
          <form onSubmit={onPasswordReset} className="account-form">
            <span className="kicker">Password recovery</span>
            <h2>Request a secure reset link.</h2>
            <p>
              Enter the email connected to your account. For privacy, the
              confirmation is the same whether or not an account exists.
            </p>
            <label>
              Email
              <input name="email" type="email" autoComplete="email" required />
            </label>
            <button
              type="submit"
              className="button button--accent"
              disabled={busy}
            >
              {busy ? "Sending…" : "Send reset instructions"}
            </button>
            <button
              type="button"
              className="account-inline-link"
              onClick={() => onModeChange("login")}
            >
              Return to sign in
            </button>
          </form>
        )}

        {message && (
          <p role="status" className="form-message form-message--success">
            {message}
          </p>
        )}
        {error && (
          <p role="alert" className="form-message form-message--error">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
