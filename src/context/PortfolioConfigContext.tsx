import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import type {
  PortfolioContextType,
  PortfolioDto,
} from "../types/portfolio";
import {
  createPortfolio,
  generatePortfolio as requestPortfolioGeneration,
  getPortfolio,
  updatePortfolio,
} from "../services/portfolioService";
import { errorMessage } from "../services/apiClient";
import { useIntake } from "./IntakeContext";
import { usePortfolioConfig } from "./PortfolioConfigContext";
import { registerDraftResetter } from "../utils/sessionCleanup";

const POLL_INTERVAL_MS = 4000;
const MAX_POLL_DURATION_MS = 20 * 60 * 1000; // 20 minutes safety ceiling

const PortfolioContext = createContext<PortfolioContextType | undefined>(undefined);

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = window.setTimeout(() => {
      cleanup();
      resolve();
    }, ms);
    const onAbort = (): void => {
      cleanup();
      reject(new DOMException("Aborted", "AbortError"));
    };
    const cleanup = (): void => {
      window.clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const { intake, repositories } = useIntake() as ReturnType<typeof useIntake> & {
    repositories?: PortfolioDto["repositories"];
  };
  const { config } = usePortfolioConfig();

  const [portfolio, setPortfolio] = useState<PortfolioDto | null>(null);
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  const pollControllerRef = useRef<AbortController | null>(null);
  const portfolioIdRef = useRef<string | null>(null);

  useEffect(() => {
    portfolioIdRef.current = portfolio?.id ?? null;
  }, [portfolio?.id]);

  const stopPolling = useCallback(() => {
    if (pollControllerRef.current) {
      pollControllerRef.current.abort();
      pollControllerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopPolling();
  }, [stopPolling]);

  useEffect(() => {
    return registerDraftResetter(() => {
      stopPolling();
      setPortfolio(null);
      setGenerating(false);
      setGenerateError(null);
    });
  }, [stopPolling]);

  const refreshPortfolio = useCallback(
    async (id?: string): Promise<PortfolioDto | null> => {
      const targetId = id || portfolioIdRef.current;
      if (!targetId) return null;
      const latest = await getPortfolio(targetId);
      setPortfolio(latest);
      return latest;
    },
    []
  );

  const pollUntilFinished = useCallback(
    async (portfolioId: string, signal: AbortSignal): Promise<PortfolioDto> => {
      const startedWaitingAt = Date.now();

      while (!signal.aborted) {
        if (Date.now() - startedWaitingAt > MAX_POLL_DURATION_MS) {
          throw new Error("Generation is taking longer than expected. Please try again.");
        }

        await sleep(POLL_INTERVAL_MS, signal);
        const latest = await getPortfolio(portfolioId);
        setPortfolio(latest);

        const status = latest.generation?.status;
        if (status === "completed") {
          return latest;
        }
        if (status === "failed") {
          throw new Error(
            latest.generation?.error || "Portfolio generation failed. Please try again."
          );
        }
        // Fallback if backend did not set generation.status explicitly
        if (!status && latest.generated?.generatedAt && latest.document) {
          return latest;
        }
      }

      throw new DOMException("Aborted", "AbortError");
    },
    []
  );

  const generate = useCallback(async (): Promise<boolean> => {
    stopPolling();
    const controller = new AbortController();
    pollControllerRef.current = controller;

    setGenerateError(null);
    setGenerating(true);

    try {
      const payload = {
        intake,
        config,
        repositories: repositories ?? portfolio?.repositories ?? [],
      };

      const saved = portfolioIdRef.current
        ? await updatePortfolio(portfolioIdRef.current, payload)
        : await createPortfolio(payload);

      setPortfolio(saved);
      portfolioIdRef.current = saved.id;

      // Returns 202 Accepted immediately and runs generation in the background on Railway
      const queued = await requestPortfolioGeneration(saved.id);
      if (queued) {
        setPortfolio(queued);
      }

      await pollUntilFinished(saved.id, controller.signal);
      setGenerating(false);
      return true;
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") {
        return false;
      }
      setGenerateError(errorMessage(err, "Failed to generate portfolio. Please try again."));
      setGenerating(false);
      return false;
    } finally {
      if (pollControllerRef.current === controller) {
        pollControllerRef.current = null;
      }
    }
  }, [config, intake, pollUntilFinished, portfolio?.repositories, repositories, stopPolling]);

  const value = useMemo<PortfolioContextType>(
    () => ({
      portfolio,
      generating,
      generateError,
      generate,
      refreshPortfolio,
    }),
    [generate, generateError, generating, portfolio, refreshPortfolio]
  );

  return (
    <PortfolioContext.Provider value={value}>
      {children}
    </PortfolioContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePortfolio(): PortfolioContextType {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error("usePortfolio must be used inside <PortfolioProvider>");
  }
  return ctx;
}