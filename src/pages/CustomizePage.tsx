import { useNavigate } from "react-router-dom";
import LiveStructure from "../components/LiveStructure";
import Arrangesettings from "../components/ArrangePortfolioSettings";
import { useIntake } from "../context/IntakeContext";
import { usePortfolio } from "../context/PortfolioContext";

export default function CustomizePage() {
  const navigate = useNavigate();
  const { intake } = useIntake();
  const { generate, generating, generateError } = usePortfolio();

  const missingBasics = !intake.name.trim() || !intake.title.trim();

  // Saves your intake + customization to your account, then generates. On success, go to the preview.
  const handleGenerate = async (): Promise<void> => {
    if (await generate()) navigate("/preview");
  };

  return (
    <div className="flex w-full flex-col gap-6 py-4 transition-colors duration-300">
      <div className="flex flex-col gap-1 text-left">
        <span className="text-xs font-semibold tracking-wider text-venom-gold uppercase">
          STEP 3 · CUSTOMIZE
        </span>
        <h1 className="text-2xl font-bold text-venom-text sm:text-3xl">
          Arrange your portfolio
        </h1>
      </div>
      <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="flex h-fit min-h-[400px] w-full items-center justify-center rounded-2xl border border-venom-border bg-venom-card/40 backdrop-blur-md text-sm text-venom-muted">
            <Arrangesettings />
          </div>
        </div>
        <div className="lg:col-span-7">
          <LiveStructure />
        </div>
      </div>

      {missingBasics && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-venom-gold sm:flex-row sm:items-center sm:justify-between"
        >
          <span>Add your name and job title in the Intake step before generating.</span>
          <button
            type="button"
            onClick={() => navigate("/intake")}
            className="rounded-lg border border-venom-gold/50 px-3 py-2 text-xs font-semibold transition hover:bg-venom-gold/20 cursor-pointer"
          >
            Go to Intake
          </button>
        </div>
      )}

      {generateError && !missingBasics && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-500/30 bg-red-950/40 p-4 text-sm text-red-300 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{generateError}</span>
          <button
            type="button"
            onClick={() => void handleGenerate()}
            disabled={generating}
            className="rounded-lg border border-red-400/50 px-3 py-2 text-xs font-semibold transition hover:bg-red-900/40 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          >
            Try again
          </button>
        </div>
      )}

      {generating && (
        <p role="status" className="text-center text-xs text-venom-secondary">
          Generating your portfolio. This can take up to a minute, please keep this page open.
        </p>
      )}

      <div className="mt-4 flex w-full items-center justify-between border-t border-venom-border pt-6">
        <button
          type="button"
          onClick={() => navigate("/intake")}
          disabled={generating}
          className="disabled:cursor-not-allowed disabled:opacity-50 flex items-center gap-2 rounded-xl border border-venom-border bg-venom-card/80 px-5 py-2.5 text-sm font-medium text-venom-text transition-all hover:border-venom-gold/50 hover:bg-venom-card-hover cursor-pointer"
        >
          &larr; Back to intake
        </button>
        <button
          type="button"
          onClick={() => void handleGenerate()}
          disabled={generating || missingBasics}
          className="flex items-center gap-2 rounded-xl bg-venom-gold px-6 py-2.5 text-sm font-semibold text-slate-950 shadow-gold-glow transition-all hover:bg-venom-gold-hover hover:shadow-[0_0_25px_var(--gold-glow)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
        >
          {generating ? "Generating..." : "Generate Final Portfolio Code"}
        </button>
      </div>
    </div>
  );
}