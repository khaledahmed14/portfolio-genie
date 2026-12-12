import { useState } from "react";
import type { FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEnvelope } from "@fortawesome/free-regular-svg-icons";
import { faEye, faEyeSlash, faLock } from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../services/apiClient";
import { pathAfterLogin } from "../config/routes";
import GithubAuthButton from "./GithubAuthButton";

const inputClass =
  "w-full bg-transparent outline-none font-normal text-[15px] text-slate-100 placeholder:text-slate-500 [-webkit-autofill]:[box-shadow:0_0_0_1000px_#020617_inset] [-webkit-autofill]:[-webkit-text-fill-color:#f1f5f9]";

export default function EmailForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  const handleSubmit = async (
    e: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(email, password);
      navigate(pathAfterLogin(location.state), { replace: true });
    } catch (err) {
      setError(errorMessage(err, "Sign in failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="email-form mx-auto flex flex-col gap-4 rounded-xl bg-black dark:bg-black/60 border border-amber-500/30 backdrop-blur-md w-[90%] md:w-[470px] lg:w-[470px] px-6 py-6 transition-colors duration-300">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <div className="text-red-400 text-xs text-center font-medium bg-red-950/50 py-2 rounded-lg border border-red-500/30">
            {error}
          </div>
        )}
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
              autoComplete="current-password"
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
              placeholder="Your password"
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
        <button
          type="submit"
          disabled={loading}
          className="group flex h-[49px] w-full items-center justify-center gap-2 rounded-xl border border-amber-500 bg-amber-500 px-6 text-[15px] font-bold leading-[155%] text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.3)] transition-all duration-300 [font-family:'Plus_Jakarta_Sans',sans-serif] hover:-translate-y-1 hover:border-amber-400 hover:bg-amber-400 hover:shadow-[0_0_28px_rgba(245,158,11,0.5)] active:translate-y-0 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span>{loading ? "Signing in..." : "Sign in"}</span>
        </button>
      </form>

      <div className="relative my-1 flex items-center justify-center">
        <div className="w-full border-t border-slate-800" />
        <span className="bg-black px-2.5 text-[11px] uppercase tracking-wider text-slate-400">
          or
        </span>
      </div>

      <GithubAuthButton mode="login" defaultEmail={email} />
    </div>
  );
}