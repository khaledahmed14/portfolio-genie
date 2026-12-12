import { useState } from "react";
import type { KeyboardEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGithub } from "@fortawesome/free-brands-svg-icons";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../services/apiClient";
import { pathAfterLogin } from "../config/routes";
import { githubUsername } from "../services/githubService";

interface GithubAuthButtonProps {
  mode: "login" | "signup";
  defaultName?: string;
  defaultEmail?: string;
}

export default function GithubAuthButton({
  mode,
  defaultName = "",
  defaultEmail = "",
}: GithubAuthButtonProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { loginWithGithub } = useAuth();

  const [open, setOpen] = useState<boolean>(false);
  const [githubInput, setGithubInput] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);

  const parsedUsername = githubUsername(githubInput);
  const normalizedUrl = parsedUsername ? `https://github.com/${parsedUsername}` : "";
  const label = mode === "signup" ? "Sign up with GitHub" : "Continue with GitHub";

  const handleOpen = (): void => {
    setError("");
    setOpen(true);
  };

  const handleClose = (): void => {
    if (submitting) return;
    setError("");
    setOpen(false);
  };

  const handleConfirm = async (): Promise<void> => {
    if (submitting) return;
    setError("");

    if (!normalizedUrl) {
      setError("Enter a valid GitHub profile URL or username (e.g. https://github.com/username).");
      return;
    }

    setSubmitting(true);
    try {
      await loginWithGithub({
        githubUrl: normalizedUrl,
        name: defaultName.trim() || undefined,
        email: defaultEmail.trim() || undefined,
      });
      setOpen(false);
      const target = mode === "signup" ? "/intake" : pathAfterLogin(location.state);
      navigate(target, { replace: true });
    } catch (err) {
      setError(errorMessage(err, "GitHub authentication failed. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleInputKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      void handleConfirm();
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="flex h-[46px] w-full items-center justify-center gap-2.5 rounded-xl border border-amber-500/35 bg-slate-950/90 px-5 text-[14px] font-semibold text-slate-100 transition-all duration-200 hover:border-amber-400 hover:bg-slate-900 cursor-pointer"
      >
        <FontAwesomeIcon icon={faGithub} className="h-4 w-4 text-amber-400" />
        <span>{label}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="github-auth-modal-title"
          onClick={handleClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-amber-500/35 bg-slate-950 p-6 text-left text-slate-100 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="github-auth-modal-title"
                  className="text-lg font-bold text-white"
                >
                  {label}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Enter your GitHub profile URL or username. It will be saved to your account and prefilled in the GitHub Fetcher.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close GitHub modal"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-900 hover:text-white cursor-pointer"
              >
                <FontAwesomeIcon icon={faXmark} className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-500/35 bg-red-950/50 px-3 py-2 text-xs font-medium text-red-300"
                >
                  {error}
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="github-auth-url-input"
                  className="text-xs font-semibold text-slate-200"
                >
                  GitHub URL or Username
                </label>
                <input
                  id="github-auth-url-input"
                  type="text"
                  value={githubInput}
                  onChange={(e) => {
                    setGithubInput(e.target.value);
                    if (error) setError("");
                  }}
                  onKeyDown={handleInputKeyDown}
                  placeholder="https://github.com/username"
                  autoFocus
                  className="w-full rounded-xl border border-amber-500/25 bg-black/80 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 outline-none focus:border-amber-400"
                />
                {normalizedUrl && (
                  <p className="text-[11px] font-mono text-amber-300/90">
                    Link to save: {normalizedUrl}
                  </p>
                )}
              </div>

              <div className="mt-1 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={submitting}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-900 cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleConfirm()}
                  disabled={submitting || !normalizedUrl}
                  className="rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? "Connecting..." : "Continue"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}