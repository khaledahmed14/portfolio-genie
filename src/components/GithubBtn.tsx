import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGithub } from "@fortawesome/free-brands-svg-icons";
import { useIntake } from "../context/IntakeContext";
import { signInWithGithub } from "../services/authService";
import { isValidGithubUrl } from "../utils/validators";

const GITHUB_USERNAME_REGEX = /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/;

function normalizeGithubUrl(rawInput: string): string | null {
  const value = rawInput.trim();
  if (!value) return null;

  if (GITHUB_USERNAME_REGEX.test(value)) {
    return `https://github.com/${value}`;
  }

  const candidateUrl = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  if (isValidGithubUrl(candidateUrl)) {
    return candidateUrl.replace(/\/+$/, "");
  }

  return null;
}

export default function GitHubBtn() {
  const navigate = useNavigate();
  const { updateField } = useIntake();

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [githubInput, setGithubInput] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  const openModal = (): void => {
    setError("");
    setIsModalOpen(true);
  };

  const closeModal = (): void => {
    if (loading) return;
    setIsModalOpen(false);
    setError("");
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setError("");

    const normalizedUrl = normalizeGithubUrl(githubInput);
    if (!normalizedUrl) {
      setError("Enter a valid GitHub username or profile URL.");
      return;
    }

    setLoading(true);
    try {
      const username = normalizedUrl.split("/").filter(Boolean).pop() ?? githubInput.trim();
      await signInWithGithub(username);
      updateField("profileUrl", normalizedUrl);
      setIsModalOpen(false);
      setGithubInput("");
      navigate("/intake");
    } catch {
      setError("GitHub sign in failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex w-full max-w-[470px] flex-col gap-4">
      <div className="flex w-full flex-wrap items-center justify-center gap-2">
        <span className="flex h-[30px] w-[128px] shrink-0 items-center justify-center whitespace-nowrap rounded-[20px] border border-amber-500/30 bg-black dark:bg-black/80 px-2 text-[13px] font-medium leading-[155%] text-amber-300 [font-family:'JetBrains_Mono',monospace]">
          github.com/you
        </span>

        <span className="flex h-[30px] w-[104px] shrink-0 items-center justify-center whitespace-nowrap rounded-[20px] border border-amber-500/30 bg-black dark:bg-black/80 px-2 text-[13px] font-medium leading-[155%] text-amber-300 [font-family:'JetBrains_Mono',monospace]">
          AI SEO copy
        </span>

        <span className="flex h-[30px] w-[128px] shrink-0 items-center justify-center whitespace-nowrap rounded-[20px] border border-amber-500/30 bg-black dark:bg-black/80 px-2 text-[13px] font-medium leading-[155%] text-amber-300 [font-family:'JetBrains_Mono',monospace]">
          1-click deploy
        </span>
      </div>

      <button
        type="button"
        onClick={openModal}
        className="group flex h-[49px] w-full items-center justify-center gap-2 rounded-xl border border-amber-500/50 bg-slate-50 dark:bg-slate-900 px-6 text-[15px] font-bold leading-[155%] text-slate-950 dark:text-white shadow-xl transition-all duration-300 [font-family:'Plus_Jakarta_Sans',sans-serif] hover:-translate-y-1 hover:border-amber-400 hover:bg-amber-500 hover:text-slate-950 hover:shadow-[0_0_28px_rgba(245,158,11,0.5)] active:translate-y-0 active:scale-[0.98] cursor-pointer"
      >
        <FontAwesomeIcon
          icon={faGithub}
          className="h-[22px] w-[22px] shrink-0 transition-transform duration-300 group-hover:rotate-[-8deg] group-hover:scale-110"
        />
        <span>Sign in with GitHub</span>
      </button>

      <div className="flex w-full items-center gap-3">
        <div className="h-px flex-1 bg-slate-800" />
        <span className="whitespace-nowrap text-[9px] font-medium text-slate-500">
          OR USE EMAIL
        </span>
        <div className="h-px flex-1 bg-slate-800" />
      </div>

      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="github-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-amber-500/30 bg-slate-950 p-6 text-left text-slate-100 shadow-2xl">
            <h2
              id="github-modal-title"
              className="text-lg font-bold text-white"
            >
              Continue with GitHub
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Enter your GitHub username or profile URL to prefill your intake.
            </p>

            <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
              {error && (
                <div className="rounded-lg border border-red-500/30 bg-red-950/50 px-3 py-2 text-xs font-medium text-red-400">
                  {error}
                </div>
              )}

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="github-username-modal-input"
                  className="text-xs font-semibold text-slate-200"
                >
                  GitHub Username or URL
                </label>
                <input
                  id="github-username-modal-input"
                  type="text"
                  value={githubInput}
                  onChange={(e) => setGithubInput(e.target.value)}
                  placeholder="khaledahmed14 or https://github.com/khaledahmed14"
                  autoFocus
                  required
                  className="w-full rounded-xl border border-amber-500/25 bg-slate-900 px-4 py-3 text-sm text-white outline-none transition focus:border-amber-400 placeholder:text-slate-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={loading}
                  className="rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? "Connecting..." : "Continue"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}