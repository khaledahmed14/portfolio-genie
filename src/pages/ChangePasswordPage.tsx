import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faEyeSlash, faLock } from "@fortawesome/free-solid-svg-icons";
import logo from "../assets/logo.png";
import type { ForgotPasswordState } from "../types/portfolio";
import { resetPassword } from "../services/authService";
import { errorMessage } from "../services/apiClient";
import { PASSWORD_MAX, PASSWORD_MIN, validateNewPassword } from "../utils/validators";

const inputClass =
  "w-full bg-transparent text-sm text-venom-text outline-none placeholder:text-venom-muted [-webkit-autofill]:[box-shadow:0_0_0_1000px_var(--color-venom-input)_inset] [-webkit-autofill]:[-webkit-text-fill-color:var(--color-venom-text)]";

export default function ChangePasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as ForgotPasswordState | null;
  const email = state?.email?.trim() || "";
  const passcode = state?.passcode?.trim() || "";

  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setError("");

    const problem = validateNewPassword(password);
    if (problem) {
      setError(problem);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match!");
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword({ email, passcode, newPassword: password, confirmPassword });
      const nextState: ForgotPasswordState = { email };
      navigate("/forgot-password-success", { state: nextState, replace: true });
    } catch (err) {
      setError(errorMessage(err, "Could not change your password. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  // Reached without going through the previous steps (e.g. typed the URL): start over.
  if (!email || !passcode) return <Navigate to="/forgot-password" replace />;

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
                type={showPassword ? "text" : "password"}
                value={password}
                autoComplete="new-password"
                maxLength={PASSWORD_MAX}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={`${PASSWORD_MIN}–${PASSWORD_MAX} characters`}
                required
                className={inputClass}
              />

              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="text-venom-muted hover:text-venom-gold transition-colors cursor-pointer shrink-0"
              >
                <FontAwesomeIcon icon={showPassword ? faEyeSlash : faEye} className="w-4 h-4" />
              </button>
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
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                autoComplete="new-password"
                maxLength={PASSWORD_MAX}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
                required
                className={inputClass}
              />

              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                aria-pressed={showConfirmPassword}
                className="text-venom-muted hover:text-venom-gold transition-colors cursor-pointer shrink-0"
              >
                <FontAwesomeIcon
                  icon={showConfirmPassword ? faEyeSlash : faEye}
                  className="w-4 h-4"
                />
              </button>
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