import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faLock } from "@fortawesome/free-solid-svg-icons";
import logo from "../assets/logo.png";
import type { ForgotPasswordState } from "../types/portfolio";

export default function ChangePasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as ForgotPasswordState | null;
  const email = state?.email?.trim() || "";

  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);

  const handleSubmit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match!");
      return;
    }

    setSubmitting(true);
    const nextState: ForgotPasswordState = { email };
    navigate("/forgot-password-success", { state: nextState });
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 transition-colors duration-300">
      <div className="my-6 flex flex-col items-center justify-center text-center">
        <div className="relative mb-2 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-amber-500/30 opacity-0 blur-2xl transition-opacity duration-300 dark:opacity-40" />
          <img
            src={logo}
            alt="PortfolioGenie logo"
            className="relative h-30 w-50 object-contain"
          />
        </div>

        <h1 className="mb-2 text-3xl font-bold tracking-tight text-venom-text">
          Create new password
        </h1>

        <p className="max-w-md text-sm text-venom-secondary">
          {email
            ? `Set a new password for ${email}.`
            : "Enter your new password and confirm it below."}
        </p>
      </div>

      <div className="mx-auto w-full max-w-lg rounded-2xl border border-venom-border bg-venom-card/90 p-6 shadow-xl backdrop-blur-md">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-950/50 py-2 px-3 text-center text-xs font-medium text-red-400">
              {error}
            </div>
          )}

          <div className="flex flex-col gap-2 text-left">
            <label
              htmlFor="new-password-input"
              className="text-[13px] font-semibold text-venom-text"
            >
              New Password
            </label>

            <div className="flex items-center gap-2 rounded-xl border border-venom-border bg-venom-input px-4 py-3 transition-colors focus-within:border-venom-gold">
              <FontAwesomeIcon
                icon={faLock}
                className="text-sm text-venom-gold"
              />

              <input
                id="new-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                required
                className="w-full bg-transparent text-sm text-venom-text outline-none placeholder:text-venom-muted"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 text-left">
            <label
              htmlFor="confirm-new-password-input"
              className="text-[13px] font-semibold text-venom-text"
            >
              Confirm Password
            </label>

            <div className="flex items-center gap-2 rounded-xl border border-venom-border bg-venom-input px-4 py-3 transition-colors focus-within:border-venom-gold">
              <FontAwesomeIcon
                icon={faLock}
                className="text-sm text-venom-gold"
              />

              <input
                id="confirm-new-password-input"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
                required
                className="w-full bg-transparent text-sm text-venom-text outline-none placeholder:text-venom-muted"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-venom-gold px-6 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/30 transition-all hover:bg-venom-gold-hover hover:shadow-[0_0_25px_var(--gold-glow)] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {submitting ? "Updating Password..." : "Change Password"}
          </button>
        </form>
      </div>

      <div className="mt-2 text-center text-sm text-venom-secondary">
        Remember your password?{" "}
        <Link
          to="/"
          className="font-semibold text-venom-gold hover:text-venom-gold-hover hover:underline"
        >
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}