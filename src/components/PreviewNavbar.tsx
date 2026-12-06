import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowUpRightFromSquare,
  faCheck,
  faCopy,
  faHashtag,
  faRocket,
  faSpinner,
} from "@fortawesome/free-solid-svg-icons";
import { usePortfolio } from "../context/PortfolioContext";
import { copyText } from "../utils/clipboard";

const secondaryButton =
  "font-heading flex items-center justify-center gap-2 rounded-xl border border-venom-border bg-venom-input px-4 py-3 text-sm font-semibold text-venom-text transition-all hover:border-venom-gold hover:bg-venom-gold/10 hover:text-venom-gold active:scale-95 cursor-pointer w-full sm:w-auto disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-venom-border disabled:hover:bg-venom-input disabled:hover:text-venom-text disabled:active:scale-100";

const smallButton =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-venom-border bg-venom-input px-3 py-2 text-xs font-semibold text-venom-text transition-all hover:border-venom-gold hover:text-venom-gold cursor-pointer disabled:cursor-not-allowed disabled:opacity-50";

export default function PreviewNavbar() {
  const { portfolio, deployState, deployError, deploy, unpublish } = usePortfolio();
  const [copied, setCopied] = useState<boolean>(false);
  const [confirmingUnpublish, setConfirmingUnpublish] = useState<boolean>(false);

  const deploying = deployState === "deploying";
  const unpublishing = deployState === "unpublishing";
  const busy = deployState !== "idle";

  const canDeploy = Boolean(portfolio?.generated);
  const isLive = Boolean(portfolio?.isPublished && portfolio.liveUrl);
  const behind = Boolean(portfolio?.hasUnpublishedChanges);
  const upToDate = isLive && !behind;

  const handleCopy = async (): Promise<void> => {
    if (!portfolio?.liveUrl) return;
    const ok = await copyText(portfolio.liveUrl);
    setCopied(ok);
    if (ok) window.setTimeout(() => setCopied(false), 2500);
  };

  const handleUnpublish = async (): Promise<void> => {
    const ok = await unpublish();
    if (ok) setConfirmingUnpublish(false);
  };

  let deployLabel = "Deploy to Live Server";
  if (deploying) deployLabel = isLive ? "Re-deploying..." : "Deploying...";
  else if (upToDate) deployLabel = "Deployed";
  else if (isLive && behind) deployLabel = "Re-deploy changes";

  return (
    <div className="w-full rounded-2xl border border-venom-border bg-venom-card/60 p-4 sm:p-6 shadow-2xl backdrop-blur-md transition-colors duration-300">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="min-w-0">
          <span className="font-step block text-[11px] font-bold tracking-[0.25em] text-venom-gold uppercase">
            STEP 4 &bull; EXPORT & PREVIEW
          </span>

          <h2 className="font-heading mt-1 text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-venom-text truncate">
            Your portfolio is ready
          </h2>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <button
            type="button"
            disabled
            title="Figma export is not available yet"
            className={secondaryButton}
          >
            <FontAwesomeIcon icon={faHashtag} className="text-xs text-venom-gold" />
            <span className="whitespace-nowrap">Export to Figma (coming soon)</span>
          </button>

          <button
            type="button"
            onClick={() => void deploy()}
            disabled={!canDeploy || busy || upToDate}
            title={canDeploy ? undefined : "Generate your portfolio first"}
            className="font-heading flex items-center justify-center gap-2 rounded-xl bg-venom-gold px-5 py-3 text-sm font-bold text-slate-950 transition-all hover:bg-venom-gold-hover shadow-gold-glow hover:shadow-[0_0_25px_var(--gold-glow)] active:scale-95 cursor-pointer w-full sm:w-auto disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100"
          >
            <span className="whitespace-nowrap">{deployLabel}</span>
            <FontAwesomeIcon
              icon={deploying ? faSpinner : upToDate ? faCheck : faRocket}
              spin={deploying}
              className="text-xs"
            />
          </button>
        </div>
      </div>

      {deployError && (
        <div
          role="alert"
          className="mt-4 flex flex-col gap-3 rounded-xl border border-red-500/30 bg-red-950/40 p-3 text-sm text-red-300 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{deployError}</span>
          <button
            type="button"
            onClick={() => void deploy()}
            disabled={busy || !canDeploy}
            className={smallButton}
          >
            Try again
          </button>
        </div>
      )}

      {isLive && portfolio?.liveUrl && (
        <div
          data-testid="live-panel"
          className="mt-4 flex flex-col gap-3 rounded-xl border border-venom-gold/40 bg-venom-gold/10 p-4"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-venom-gold px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-slate-950">
              <span className="h-1.5 w-1.5 rounded-full bg-slate-950" />
              Live
            </span>
            <span className="text-xs text-venom-secondary">
              Anyone with this link can view your portfolio.
            </span>
          </div>

          <a
            href={portfolio.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all font-mono text-sm font-semibold text-venom-gold underline-offset-2 hover:underline"
          >
            {portfolio.liveUrl}
          </a>

          {behind && (
            <p
              role="status"
              className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-venom-gold"
            >
              You generated a newer version after your last deploy. The live site still shows
              the previous one. Click “Re-deploy changes” to update it (the link stays the same).
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void handleCopy()} className={smallButton}>
              <FontAwesomeIcon icon={copied ? faCheck : faCopy} />
              {copied ? "Link copied!" : "Copy link"}
            </button>
            <a
              href={portfolio.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={smallButton}
            >
              <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
              Visit live site
            </a>

            {confirmingUnpublish ? (
              <span className="ml-auto flex flex-wrap items-center gap-2 text-xs text-venom-secondary">
                Take it offline?
                <button
                  type="button"
                  onClick={() => void handleUnpublish()}
                  disabled={busy}
                  className="rounded-lg border border-red-500/50 bg-red-950/40 px-3 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-900/50 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {unpublishing ? "Taking offline..." : "Yes, unpublish"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingUnpublish(false)}
                  disabled={busy}
                  className={smallButton}
                >
                  Cancel
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingUnpublish(true)}
                disabled={busy}
                className={`${smallButton} ml-auto`}
              >
                Unpublish
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
