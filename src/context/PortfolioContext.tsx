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
import type { ExperienceItem, IntakeData, PortfolioDto } from "../types/portfolio";
import { ApiError, errorMessage } from "../services/apiClient";
import {
  createPortfolio,
  generatePortfolio,
  getPortfolio,
  listPortfolios,
  publishPortfolio,
  unpublishPortfolio,
  updatePortfolio,
} from "../services/portfolioService";
import type { PortfolioPayload } from "../services/portfolioService";
import { MAX_REPOSITORIES } from "../services/githubService";
import { useAuth } from "./AuthContext";
import { useGithubData } from "./GithubDataContext";
import { useIntake } from "./IntakeContext";
import { usePortfolioConfig } from "./PortfolioConfigContext";
import { registerDraftResetter } from "../utils/sessionCleanup";

type DeployState = "idle" | "deploying" | "unpublishing";

interface PortfolioContextType {
  portfolio: PortfolioDto | null;
  /** false until the saved portfolio (if any) has been loaded after sign-in. */
  ready: boolean;
  generating: boolean;
  deployState: DeployState;
  generateError: string;
  deployError: string;
  generate: () => Promise<boolean>;
  deploy: () => Promise<boolean>;
  unpublish: () => Promise<boolean>;
  clearErrors: () => void;
}

const ID_KEY = "portfolio-id-v1";

const readId = (): string | null => {
  try {
    return localStorage.getItem(ID_KEY);
  } catch {
    return null;
  }
};
const writeId = (id: string | null): void => {
  try {
    if (id) localStorage.setItem(ID_KEY, id);
    else localStorage.removeItem(ID_KEY);
  } catch {
    /* storage unavailable */
  }
};

const clip = (value: string, max: number): string => value.trim().slice(0, max);

const sanitizeAvatarForPayload = (value: string): string => {
  const trimmed = value.trim().slice(0, 750_000);
  if (!trimmed) return "";
  if (/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return clip(trimmed, 500);
};

function toExperiencesPayload(experiences: ExperienceItem[] | undefined): ExperienceItem[] {
  if (!Array.isArray(experiences)) return [];
  return experiences
    .slice(0, 20)
    .map((item, idx) => {
      const role = clip(String(item?.role ?? ""), 120);
      const company = clip(String(item?.company ?? ""), 120);
      const period = clip(String(item?.period ?? ""), 80);
      const description = clip(String(item?.description ?? ""), 800);
      const tags = Array.isArray(item?.tags)
        ? item.tags
            .map((t) => clip(String(t ?? ""), 40))
            .filter(Boolean)
            .slice(0, 12)
        : [];

      if (!role && !company && !period && !description && tags.length === 0) {
        return null;
      }

      return {
        id: clip(String(item?.id ?? ""), 80) || `exp-${idx + 1}`,
        role: role || "Role",
        company,
        period,
        description,
        tags,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
}

/** Trim and cut every field to the limits the backend enforces (portfolioValidator.js). */
function toIntakePayload(intake: IntakeData): IntakeData {
  return {
    profileUrl: clip(intake.profileUrl, 200),
    avatarUrl: sanitizeAvatarForPayload(intake.avatarUrl),
    name: clip(intake.name, 80),
    title: clip(intake.title, 120),
    bio: clip(intake.bio, 1000),
    skills: intake.skills
      .map((s) => clip(s, 40))
      .filter(Boolean)
      .slice(0, 30),
    experiences: toExperiencesPayload(intake.experiences),
    email: clip(intake.email, 254),
    linkedin: clip(intake.linkedin, 200),
    twitter: clip(intake.twitter, 200),
    website: clip(intake.website, 200),
  };
}

// Publishing/unpublishing responses omit the (large) HTML document: keep the one we have.
const keepDocument = (next: PortfolioDto, prev: PortfolioDto | null): PortfolioDto => ({
  ...next,
  document: next.document ?? prev?.document,
});

const PortfolioContext = createContext<PortfolioContextType | undefined>(undefined);

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { intake, replaceIntake, updateField } = useIntake();
  const { config, replaceConfig } = usePortfolioConfig();
  const github = useGithubData();

  const [portfolio, setPortfolio] = useState<PortfolioDto | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [generating, setGenerating] = useState<boolean>(false);
  const [deployState, setDeployState] = useState<DeployState>("idle");
  const [generateError, setGenerateError] = useState<string>("");
  const [deployError, setDeployError] = useState<string>("");

  const intakeRef = useRef(intake);
  const hydrate = useRef({ replaceIntake, replaceConfig, updateField, seed: github.seed });
  useEffect(() => {
    intakeRef.current = intake;
    hydrate.current = { replaceIntake, replaceConfig, updateField, seed: github.seed };
  });

  useEffect(
    () =>
      registerDraftResetter(() => {
        setPortfolio(null);
        setGenerateError("");
        setDeployError("");
        writeId(null);
      }),
    []
  );

  const userId = user?.id ?? null;
  const userGithubUrl = (user?.githubUrl || "").trim();

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    (async () => {
      let found: PortfolioDto | null = null;
      try {
        const storedId = readId();
        if (storedId) {
          try {
            found = await getPortfolio(storedId);
          } catch (err) {
            if (!(err instanceof ApiError) || (err.status !== 404 && err.status !== 400)) throw err;
            writeId(null);
          }
        }
        if (!found) {
          const list = await listPortfolios();
          if (list.length > 0) found = await getPortfolio(list[0].id);
        }
      } catch {
        found = null;
      }
      if (cancelled) return;

      if (found) {
        writeId(found.id);
        setPortfolio(found);
        if (!intakeRef.current.name.trim()) {
          hydrate.current.replaceIntake({
            ...found.intake,
            profileUrl: found.intake.profileUrl || userGithubUrl,
          });
          hydrate.current.replaceConfig(found.config);
          hydrate.current.seed(found.intake.profileUrl || userGithubUrl, found.repositories);
        } else if (!intakeRef.current.profileUrl.trim() && userGithubUrl) {
          hydrate.current.updateField("profileUrl", userGithubUrl);
        }
      } else if (!intakeRef.current.profileUrl.trim() && userGithubUrl) {
        hydrate.current.updateField("profileUrl", userGithubUrl);
      }
      setLoadedFor(userId);
    })();

    return () => {
      cancelled = true;
      setLoadedFor(null);
    };
  }, [userId, userGithubUrl]);

  const portfolioId = portfolio?.id;

  const generate = useCallback(async (): Promise<boolean> => {
    setGenerateError("");
    setDeployError("");

    if (!intake.name.trim() || !intake.title.trim()) {
      setGenerateError("Add your name and job title in the Intake step before generating.");
      return false;
    }

    setGenerating(true);
    try {
      let repositories: PortfolioPayload["repositories"] = [];
      if (intake.profileUrl.trim()) {
        try {
          repositories = (await github.load(intake.profileUrl)).slice(0, MAX_REPOSITORIES);
        } catch {
          repositories = [];
        }
      }

      const payload: PortfolioPayload = { intake: toIntakePayload(intake), config, repositories };

      let saved: PortfolioDto;
      if (portfolioId) {
        try {
          saved = await updatePortfolio(portfolioId, payload);
        } catch (err) {
          if (err instanceof ApiError && err.status === 404) saved = await createPortfolio(payload);
          else throw err;
        }
      } else {
        saved = await createPortfolio(payload);
      }
      writeId(saved.id);

      let latest = await generatePortfolio(saved.id);

      // Poll until background generation finishes or times out (up to ~2 minutes)
      const maxPolls = 60;
      const pollIntervalMs = 2000;
      for (let i = 0; i < maxPolls; i += 1) {
        const genStatus = latest?.generation?.status;
        if (genStatus !== "generating") break;
        await new Promise((resolve) => window.setTimeout(resolve, pollIntervalMs));
        latest = await getPortfolio(saved.id);
      }

      setPortfolio(latest);

      if (latest?.generation?.status === "generating") {
        setGenerateError(
          "Generation is still running in the background. Wait a moment and try again."
        );
        return false;
      }

      if (latest?.generation?.status === "failed") {
        setGenerateError(
          latest.generation.error || "Could not generate your portfolio. Please try again."
        );
        return false;
      }

      if (!latest?.document || !latest?.generated) {
        setGenerateError("No portfolio output was returned. Please try again.");
        return false;
      }

      return true;
    } catch (err) {
      setGenerateError(errorMessage(err, "Could not generate your portfolio. Please try again."));
      return false;
    } finally {
      setGenerating(false);
    }
  }, [intake, config, github, portfolioId]);

  const deploy = useCallback(async (): Promise<boolean> => {
    setDeployError("");
    if (!portfolio?.generated) {
      setDeployError("Generate your portfolio first.");
      return false;
    }
    setDeployState("deploying");
    try {
      const next = await publishPortfolio(portfolio.id);
      setPortfolio((prev) => keepDocument(next, prev));
      return true;
    } catch (err) {
      setDeployError(errorMessage(err, "Deployment failed. Please try again."));
      return false;
    } finally {
      setDeployState("idle");
    }
  }, [portfolio]);

  const unpublish = useCallback(async (): Promise<boolean> => {
    setDeployError("");
    if (!portfolio) return false;
    setDeployState("unpublishing");
    try {
      const next = await unpublishPortfolio(portfolio.id);
      setPortfolio((prev) => keepDocument(next, prev));
      return true;
    } catch (err) {
      setDeployError(errorMessage(err, "Could not take the portfolio offline. Please try again."));
      return false;
    } finally {
      setDeployState("idle");
    }
  }, [portfolio]);

  const clearErrors = useCallback(() => {
    setGenerateError("");
    setDeployError("");
  }, []);

  const value = useMemo<PortfolioContextType>(
    () => ({
      portfolio,
      ready: userId !== null && loadedFor === userId,
      generating,
      deployState,
      generateError,
      deployError,
      generate,
      deploy,
      unpublish,
      clearErrors,
    }),
    [portfolio, userId, loadedFor, generating, deployState, generateError, deployError, generate, deploy, unpublish, clearErrors]
  );

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePortfolio(): PortfolioContextType {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error("usePortfolio must be used inside <PortfolioProvider>");
  return ctx;
}