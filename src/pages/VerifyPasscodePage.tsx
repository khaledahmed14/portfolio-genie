import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faKey } from "@fortawesome/free-solid-svg-icons";
import logo from "../assets/logo.png";
import type { ForgotPasswordState } from "../types/portfolio";
import { forgotPassword, verifyPasscode } from "../services/authService";
import { errorMessage } from "../services/apiClient";
import { PASSCODE_LENGTH, isValidPasscode } from "../utils/validators";

// Matches the server's resend cooldown (RESET_RESEND_COOLDOWN_SECONDS, default 60).
const RESEND_COOLDOWN_SECONDS = 60;

export default function VerifyPasscodePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as ForgotPasswordState | null;
  const email = state?.email?.trim() || "";

  const [passcode, setPasscode] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [resentMessage, setResentMessage] = useState<string>("");
  const [verifying, setVerifying] = useState<boolean>(false);
  const [resending, setResending] = useState<boolean>(false);
  // a code was just requested on the previous page, so the cooldown starts now
  const [resendIn, setResendIn] = useState<number>(RESEND_COOLDOWN_SECONDS);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = window.setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendIn]);

  const handleResend = async (): Promise<void> => {
    setError("");
    setResentMessage("");
    setResending(true);
    try {
      setResentMessage(await forgotPassword(email));
      setResendIn(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setError(errorMessage(err, "Could not resend the passcode. Please try again."));
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setError("");
    setResentMessage("");

    const cleanedCode = passcode.trim();
    if (!isValidPasscode(cleanedCode)) {
      setError(`Enter the ${PASSCODE_LENGTH}-digit passcode sent to your email.`);
      return;
    }

    setVerifying(true);
    try {
      await verifyPasscode(email, cleanedCode);
      // The code is needed again on the next screen: the server re-checks it when the password is set.
      const nextState: ForgotPasswordState = { email, passcode: cleanedCode };
      navigate("/change-password", { state: nextState });
    } catch (err) {
      setError(errorMessage(err, "Could not verify the passcode. Please try again."));
    } finally {
      setVerifying(false);
    }
  };

  if (!email) return <Navigate to="/forgot-password" replace />;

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
          Enter passcode
        </h1>

        <p className="max-w-md text-sm text-venom-secondary">
          If an account exists for{" "}
          <span className="font-semibold text-venom-gold">
            {email || "your email address"}
          </span>
          we sent a verification code. Enter it below to set a new password.
        </p>
      </div>

      <div className="mx-auto w-full max-w-lg rounded-2xl border border-venom-border bg-venom-card/90 p-6 shadow-xl backdrop-blur-md">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-950/50 py-2 px-3 text-center text-xs font-medium text-red-400">
              {error}
            </div>
          )}

          {resentMessage && !error && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 py-2 px-3 text-center text-xs font-medium text-venom-gold">
              {resentMessage}
            </div>
          )}

          <div className="flex flex-col gap-2 text-left">
            <label
              htmlFor="passcode-input"
              className="text-[13px] font-semibold text-venom-text"
            >
              Verification Passcode
            </label>

            <div className="flex items-center gap-2 rounded-xl border border-venom-border bg-venom-input px-4 py-3 transition-colors focus-within:border-venom-gold">
              <FontAwesomeIcon
                icon={faKey}
                className="text-sm text-venom-gold"
              />

              <input
                id="passcode-input"
                type="text"
                inputMode="numeric"
                maxLength={PASSCODE_LENGTH}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value.replace(/\D/g, ""))}
                autoComplete="one-time-code"
                placeholder="Enter passcode"
                required
                className="w-full bg-transparent text-sm tracking-[0.25em] text-venom-text outline-none placeholder:tracking-normal placeholder:text-venom-muted"
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-venom-secondary">
            <span>Didn't receive the code?</span>
            <button
              type="button"
              onClick={handleResend}
              disabled={resendIn > 0 || resending}
              className="disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-venom-gold transition-colors hover:text-venom-gold-hover hover:underline cursor-pointer"
            >
              {resending ? "Sending..." : resendIn > 0 ? `Resend in ${resendIn}s` : "Resend passcode"}
            </button>
          </div>

          <button
            type="submit"
            disabled={verifying}
            className="disabled:opacity-50 disabled:cursor-not-allowed mt-1 flex h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-venom-gold px-6 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/30 transition-all hover:bg-venom-gold-hover hover:shadow-[0_0_25px_var(--gold-glow)] active:scale-[0.98] cursor-pointer"
          >
            {verifying ? "Verifying..." : "Verify Passcode"}
          </button>
        </form>
      </div>

      <div className="mt-2 flex items-center justify-center gap-4 text-sm text-venom-secondary">
        <Link
          to="/forgot-password"
          className="font-semibold text-venom-gold hover:text-venom-gold-hover hover:underline"
        >
          Change email
        </Link>
        <span>·</span>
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