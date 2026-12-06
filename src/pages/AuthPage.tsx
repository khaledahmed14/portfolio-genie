import { Link } from "react-router-dom";
import AuthHero from "../components/AuthHero";
import { useAuth } from "../context/AuthContext";
import EmailForm from "../components/EmailForm";

const FEATURE_CHIPS = ["github.com/you", "AI SEO copy", "1-click deploy"];

export default function AuthPage() {
  const { sessionExpired } = useAuth();

  return (
    <div className="flex w-full max-w-2xl flex-1 flex-col items-center justify-between text-center transition-colors duration-300">
      <div className="flex flex-col items-center justify-center w-full">
        <AuthHero />
        <div className="flex w-full max-w-[470px] flex-wrap items-center justify-center gap-2">
          {FEATURE_CHIPS.map((chip) => (
            <span
              key={chip}
              className="flex h-[30px] shrink-0 items-center justify-center whitespace-nowrap rounded-[20px] border border-amber-500/30 bg-black dark:bg-black/80 px-3 text-[13px] font-medium leading-[155%] text-amber-300 [font-family:'JetBrains_Mono',monospace]"
            >
              {chip}
            </span>
          ))}
        </div>
        {sessionExpired && (
          <div
            role="alert"
            className="mt-4 w-full max-w-[470px] rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-medium text-venom-gold"
          >
            Your session expired. Please sign in again.
          </div>
        )}
        <div className="mt-6 text-start w-full">
          <EmailForm />
        </div>
        <div className="mt-6 flex w-full items-center justify-around text-sm px-2">
          <Link
            to="/forgot-password"
            className="text-venom-secondary hover:text-venom-gold transition-colors cursor-pointer"
          >
            Forgot password?
          </Link>

          <Link
            to="/signup"
            className="font-semibold text-venom-gold hover:text-venom-gold-hover transition-colors cursor-pointer"
          >
            Create an account &rarr;
          </Link>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center gap-4 pt-12 text-center w-full">
        

        <p className="max-w-xl px-4 text-[11px] leading-relaxed text-venom-muted">
          Your portfolio is generated on our server and only becomes public when you deploy it. You can take it offline at any time.
        </p>
      </div>
    </div>
  );
}