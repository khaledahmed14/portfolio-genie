import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useIntake } from "../context/IntakeContext";
import { useGithubFor } from "../context/GithubDataContext";

const FALLBACK_NAME = "Developer";

export default function WelcomeBanner() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { intake } = useIntake();
  const gh = useGithubFor(intake.profileUrl);
  const [loggingOut, setLoggingOut] = useState<boolean>(false);

  const displayName =
    intake.name.trim() ||
    (gh.loaded ? gh.name.trim() : "") ||
    user?.name.trim() ||
    FALLBACK_NAME;

  const displayAvatar =
    intake.avatarUrl.trim() || (gh.loaded ? gh.avatarUrl.trim() : "");

  const initial = displayName.charAt(0).toUpperCase();

  const handleLogout = async (): Promise<void> => {
    setLoggingOut(true);
    await logout(); // clears the server session and this browser's drafts
    navigate("/auth", { replace: true });
  };

  return (
    <div className="w-full text-left text-venom-text transition-colors duration-300">
      <div className="flex items-center justify-between gap-4 rounded-2xl border border-venom-border bg-venom-card px-4 py-4 shadow-lg backdrop-blur-md sm:px-6">
        <div className="flex min-w-0 items-center gap-4">
          {displayAvatar ? (
            <img
              src={displayAvatar}
              alt={`${displayName} avatar`}
              className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-venom-gold/50 ring-offset-[3px] ring-offset-venom-card shadow-md"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#f59e0b_14.29%,#fbbf24_85.71%)] text-base font-semibold text-slate-950 ring-2 ring-venom-gold/50 ring-offset-[3px] ring-offset-venom-card shadow-md">
              {initial}
            </div>
          )}
          <div className="min-w-0 text-left">
            <p className="truncate text-[17px] font-bold leading-tight text-venom-text">
              Welcome back, {displayName}! 👋
            </p>
            <p className="truncate text-xs text-venom-muted">
              {user ? `Signed in as ${user.email}` : "Signed in"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="disabled:opacity-60 disabled:cursor-not-allowed flex shrink-0 items-center gap-2 rounded-xl border border-venom-border bg-venom-input px-4 py-2 text-[13px] font-semibold text-venom-text transition-all hover:border-venom-gold hover:bg-venom-gold hover:text-slate-950 shadow-sm"
        >
          <span>🚪</span>
          <span className="hidden sm:inline">{loggingOut ? "Logging out..." : "Logout"}</span>
        </button>
      </div>
    </div>
  );
}