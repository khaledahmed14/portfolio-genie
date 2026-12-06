import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import type {
  PortfolioConfig,
  PortfolioConfigContextType,
  PortfolioSection,
} from "../types/portfolio";
import { registerDraftResetter } from "../utils/sessionCleanup";
import {
  DEFAULT_PRIMARY,
  DEFAULT_SECONDARY,
  normalizeHex,
} from "../utils/colors";
import { clamp } from "../utils/validators";

const DEFAULT_BACKGROUND = "#0B0F19";

export const DEFAULT_CONFIG: PortfolioConfig = {
  sections: [
    { id: 1, title: "Hero / Intro", enabled: true },
    { id: 2, title: "About Me", enabled: true },
    { id: 3, title: "Featured GitHub Projects", enabled: true },
    { id: 4, title: "Work Experience", enabled: true },
    { id: 5, title: "Technical Skills Grid", enabled: true },
    { id: 6, title: "Contact & Social Links", enabled: true },
  ],
  projectCount: 6,
  toggles: {
    showStars: true,
    showBadges: true,
    showContactForm: true,
    darkByDefault: true,
  },
  primaryColor: DEFAULT_PRIMARY,
  secondaryColor: DEFAULT_SECONDARY,
  backgroundColor: DEFAULT_BACKGROUND,
};

const STORAGE_KEY = "portfolio-config-v1";

function isSection(value: unknown): value is PortfolioSection {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "number" &&
    typeof v.title === "string" &&
    typeof v.enabled === "boolean"
  );
}

/** Turns anything (localStorage, a server response) into a valid PortfolioConfig. */
function normalizeConfig(saved: unknown): PortfolioConfig {
  if (typeof saved !== "object" || saved === null) return DEFAULT_CONFIG;
  const s = saved as Record<string, unknown>;

  const savedSections: PortfolioSection[] = Array.isArray(s.sections)
    ? s.sections.filter(isSection)
    : [];

  const ids = savedSections.map((x) => x.id).sort().join();
  const defaultIds = DEFAULT_CONFIG.sections.map((x) => x.id).sort().join();
  const sections = ids === defaultIds ? savedSections : DEFAULT_CONFIG.sections;

  const savedToggles =
    typeof s.toggles === "object" && s.toggles !== null
      ? (s.toggles as Partial<PortfolioConfig["toggles"]>)
      : {};

  return {
    sections,
    projectCount:
      typeof s.projectCount === "number" && Number.isFinite(s.projectCount)
        ? clamp(Math.round(s.projectCount), 1, 12)
        : DEFAULT_CONFIG.projectCount,
    toggles: { ...DEFAULT_CONFIG.toggles, ...savedToggles },
    primaryColor:
      (typeof s.primaryColor === "string" && normalizeHex(s.primaryColor)) ||
      DEFAULT_CONFIG.primaryColor,
    secondaryColor:
      (typeof s.secondaryColor === "string" && normalizeHex(s.secondaryColor)) ||
      DEFAULT_CONFIG.secondaryColor,
    backgroundColor:
      (typeof s.backgroundColor === "string" && normalizeHex(s.backgroundColor)) ||
      DEFAULT_CONFIG.backgroundColor,
  };
}

function loadConfig(): PortfolioConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    return normalizeConfig(JSON.parse(raw));
  } catch {
    return DEFAULT_CONFIG;
  }
}

const PortfolioConfigContext = createContext<
  PortfolioConfigContextType | undefined
>(undefined);

interface PortfolioConfigProviderProps {
  children: ReactNode;
}

export function PortfolioConfigProvider({
  children,
}: PortfolioConfigProviderProps) {
  const [config, setConfig] = useState<PortfolioConfig>(loadConfig);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      /* storage unavailable */
    }
  }, [config]);

  useEffect(() => registerDraftResetter(() => setConfig(DEFAULT_CONFIG)), []);

  const replaceConfig = useCallback((data: unknown) => {
    setConfig(normalizeConfig(data));
  }, []);

  const value = useMemo<PortfolioConfigContextType>(
    () => ({ config, setConfig, replaceConfig }),
    [config, replaceConfig]
  );

  return (
    <PortfolioConfigContext.Provider value={value}>
      {children}
    </PortfolioConfigContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePortfolioConfig(): PortfolioConfigContextType {
  const ctx = useContext(PortfolioConfigContext);
  if (!ctx) {
    throw new Error(
      "usePortfolioConfig must be used inside <PortfolioConfigProvider>"
    );
  }
  return ctx;
}