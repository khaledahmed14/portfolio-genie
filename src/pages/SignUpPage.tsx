import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../assets/logo.png";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEnvelope } from "@fortawesome/free-regular-svg-icons";
import { faEye, faEyeSlash, faLock, faUser } from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../services/apiClient";
import {
  NAME_MAX,
  PASSWORD_MAX,
  PASSWORD_MIN,
  validateName,
  validateNewPassword,
} from "../utils/validators";
import GithubAuthButton from "../components/GithubAuthButton";

const inputClass =
  "w-full bg-transparent outline-none font-normal text-[15px] text-slate-100 placeholder:text-slate-500 [-webkit-autofill]:[box-shadow:0_0_0_1000px_#020617_inset] [-webkit-autofill]:[-webkit-text-fill-color:#f1f5f9]";

export default function SignUpPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  const handleSubmit = async (
    e: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    e.preventDefault();
    setError("");

    const problem = validateName(name) ?? validateNewPassword(password);
    if (problem) {
      setError(problem);
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match!");
      return;
    }

    setLoading(true);
    try {
      await register({ name, email, password, confirmPassword });
      navigate("/intake", { replace: true });
    } catch (err) {
      setError(errorMessage(err, "Sign up failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full flex flex-col items-center justify-center pt-2 pb-12">
      <div className="relative mb-4 flex justify-center items-center">
        <div className="absolute inset-0 rounded-full blur-2xl opacity-0 dark:opacity-40 bg-amber-500/30 transition-opacity duration-300"></div>
        <img
          src={logo}
          alt="VenomAi Big Logo"
          className="relative w-50 h-30 object-contain"
        />
      </div>

      <div className="text-center mb-8">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)] transition-colors duration-300 drop-shadow-sm">
          Create your account
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)] transition-colors duration-300 max-w-sm mx-auto font-medium">
          Start building high-impact developer portfolios in seconds.
        </p>
      </div>

      <div className="w-full max-w-md">
        <div className="email-form mx-auto flex flex-col gap-4 rounded-xl bg-black dark:bg-black/60 border border-amber-500/30 backdrop-blur-md w-[90%] md:w-[470px] lg:w-[470px] px-6 py-6 transition-colors duration-300">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {error && (
              <div className="text-red-400 text-xs text-center font-medium bg-red-950/50 py-2 rounded-lg border border-red-500/30">
                {error}
              </div>
            )}

            <div className="flex flex-col gap-2">
              <label htmlFor="name-input" className="text-slate-200 font-semibold text-[13px]">
                Full Name
              </label>
              <div className="w-full gap-2 flex items-center border border-amber-500/20 bg-slate-950/80 dark:bg-black/80 rounded-xl px-4 py-[12px] focus-within:border-amber-400 transition-colors">
                <span>
                  <FontAwesomeIcon icon={faUser} className="w-4 h-4 text-amber-500/70" />
                </span>
                <input
                  type="text"
                  name="name"
                  id="name-input"
                  value={name}
                  autoComplete="name"
                  maxLength={NAME_MAX}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClass}
                  placeholder="Ada Lovelace"
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="email-input" className="text-slate-200 font-semibold text-[13px]">
                Email
              </label>
              <div className="w-full gap-2 flex items-center border border-amber-500/20 bg-slate-950/80 dark:bg-black/80 rounded-xl px-4 py-[12px] focus-within:border-amber-400 transition-colors">
                <span>
                  <FontAwesomeIcon icon={faEnvelope} className="w-4 h-4 text-amber-500/70" />
                </span>
                <input
                  type="email"
                  name="Email"
                  id="email-input"
                  value={email}
                  autoComplete="email"
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                  placeholder="you@company.dev"
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="password-input" className="text-slate-200 font-semibold text-[13px]">
                Password
              </label>
              <div className="flex items-center gap-2 px-4 w-full border border-amber-500/20 bg-slate-950/80 dark:bg-black/80 rounded-xl py-[12px] focus-within:border-amber-400 transition-colors">
                <span>
                  <FontAwesomeIcon icon={faLock} className="w-4 h-4 text-amber-500/70" />
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  id="password-input"
                  value={password}
                  autoComplete="new-password"
                  maxLength={PASSWORD_MAX}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputClass}
                  placeholder={`${PASSWORD_MIN}–${PASSWORD_MAX} characters`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="text-slate-400 hover:text-amber-400 transition-colors cursor-pointer shrink-0"
                >
                  <FontAwesomeIcon icon={showPassword ? faEyeSlash : faEye} className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="confpassword-input" className="text-slate-200 font-semibold text-[13px]">
                Confirm Password
              </label>
              <div className="flex items-center gap-2 px-4 w-full border border-amber-500/20 bg-slate-950/80 dark:bg-black/80 rounded-xl py-[12px] focus-within:border-amber-400 transition-colors">
                <span>
                  <FontAwesomeIcon icon={faLock} className="w-4 h-4 text-amber-500/70" />
                </span>
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirm_password"
                  id="confpassword-input"
                  value={confirmPassword}
                  autoComplete="new-password"
                  maxLength={PASSWORD_MAX}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={inputClass}
                  placeholder="Re-enter your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                  aria-pressed={showConfirmPassword}
                  className="text-slate-400 hover:text-amber-400 transition-colors cursor-pointer shrink-0"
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
              disabled={loading}
              className="group flex h-[49px] w-full items-center justify-center gap-2 rounded-xl border border-amber-500 bg-amber-500 px-6 text-[15px] font-bold leading-[155%] text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.3)] transition-all duration-300 hover:-translate-y-1 hover:border-amber-400 hover:bg-amber-400 hover:shadow-[0_0_28px_rgba(245,158,11,0.5)] active:translate-y-0 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>{loading ? "Creating Account..." : "Create Account"}</span>
            </button>
          </form>

          <div className="relative my-1 flex items-center justify-center">
            <div className="w-full border-t border-slate-800" />
            <span className="bg-black px-2.5 text-[11px] uppercase tracking-wider text-slate-400">
              or
            </span>
          </div>

          <GithubAuthButton mode="signup" defaultName={name} defaultEmail={email} />
        </div>

        <div className="flex justify-center mt-4">
          <span className="whitespace-nowrap text-[14px] text-center font-medium text-slate-500">
            Already have an account?{" "}
            <Link
              to="/"
              className="font-semibold text-venom-gold hover:text-venom-gold-hover transition-colors cursor-pointer"
            >
              Sign in
            </Link>
          </span>
        </div>
      </div>
    </div>
  );
}