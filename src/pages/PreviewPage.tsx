import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PreviewNavbar from "../components/PreviewNavbar";
import CodeInjectionContainer from "../components/CodeInjectionContainer";
import { FullPageMessage } from "../components/ProtectedRoute";
import { usePortfolio } from "../context/PortfolioContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faDownload, faCheck } from "@fortawesome/free-solid-svg-icons";

export default function PreviewPage() {
  const navigate = useNavigate();
  const { portfolio, ready } = usePortfolio();
  const [downloaded, setDownloaded] = useState<boolean>(false);

  if (!ready) return <FullPageMessage text="Loading your portfolio…" />;

  const document = portfolio?.document;
  const generated = portfolio?.generated;

  if (!portfolio || !generated || !document) {
    return (
      <div className="flex w-full max-w-xl flex-col items-center gap-4 rounded-2xl border border-venom-border bg-venom-card/60 p-8 text-center shadow-xl">
        <h2 className="text-xl font-bold text-venom-text">Nothing generated yet</h2>
        <p className="text-sm text-venom-secondary">
          Go back to Customize and click “Generate Final Portfolio Code” to build your portfolio.
        </p>
        <button
          type="button"
          onClick={() => navigate("/customize")}
          className="rounded-xl bg-venom-gold px-6 py-2.5 text-sm font-semibold text-slate-950 shadow-gold-glow transition-all hover:bg-venom-gold-hover cursor-pointer"
        >
          Go to Customize
        </button>
      </div>
    );
  }

  // The preview is exactly the file that gets deployed, so download that same file.
  const handleDownload = (): void => {
    const url = URL.createObjectURL(new Blob([document], { type: "text/html" }));
    const link = window.document.createElement("a");
    link.href = url;
    link.download = "index.html";
    link.click();
    URL.revokeObjectURL(url);
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 3000);
  };

  return (
    <div className="flex w-full flex-col gap-6 py-4 transition-colors duration-300">
      <div className="w-full">
        <PreviewNavbar />
      </div>

      {generated.isFallback && (
        <p
          role="status"
          className="rounded-xl border border-venom-border bg-venom-card/60 px-4 py-3 text-xs text-venom-secondary"
        >
          This portfolio was built with the basic built-in template because no AI key is
          configured on the server. Set <code>GEMINI_API_KEY</code> or{" "}
          <code>OPENAI_API_KEY</code> in the backend <code>.env</code> to get AI-written content.
        </p>
      )}
      {!generated.isFallback && !generated.usesThemeColors && (
        <p
          role="status"
          className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-venom-gold"
        >
          The AI did not use your theme colors everywhere. Click “Back to customize” and generate
          again to retry.
        </p>
      )}

      <CodeInjectionContainer document={document} />

      <div className="fixed bottom-6 right-6 z-50">
        <button
          type="button"
          onClick={handleDownload}
          className="flex items-center gap-2.5 rounded-xl bg-venom-gold px-5 py-3.5 text-sm font-semibold text-slate-950 shadow-2xl transition-all hover:bg-venom-gold-hover active:scale-95 shadow-gold-glow cursor-pointer"
        >
          <FontAwesomeIcon icon={downloaded ? faCheck : faDownload} className="text-xs" />
          <span className="whitespace-nowrap font-sans">
            {downloaded ? "Downloaded!" : "Download index.html"}
          </span>
        </button>
      </div>

      <div className="mt-4 flex w-full flex-wrap items-center justify-between gap-4 border-t border-venom-border pt-6">
        <button
          type="button"
          onClick={() => navigate("/customize")}
          className="flex items-center gap-2 rounded-xl border border-venom-border bg-venom-card/80 px-5 py-2.5 text-sm font-medium text-venom-text transition-all hover:border-venom-gold/50 hover:bg-venom-card-hover cursor-pointer"
        >
          &larr; Back to customize
        </button>

        <p className="text-xs text-venom-muted">
          Tip: this preview is the same single file you can download or deploy.
        </p>
      </div>
    </div>
  );
}
