import type { Dispatch, SetStateAction } from "react";

/* ---------- Theme ---------- */
import type { Theme } from "./common";
export type { Theme } from "./common";

export interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
}

/* ---------- Intake ---------- */
export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  period: string;
  description: string;
  tags?: string[];
}

export interface IntakeData {
  profileUrl: string;
  avatarUrl: string;
  name: string;
  title: string;
  bio: string;
  skills: string[];
  experiences: ExperienceItem[];
  email: string;
  linkedin: string;
  twitter: string;
  website: string;
}

export type IntakeTextField = Exclude<keyof IntakeData, "skills" | "experiences">;

export type SkillsUpdater = string[] | ((prev: string[]) => string[]);

export type ExperiencesUpdater =
  | ExperienceItem[]
  | ((prev: ExperienceItem[]) => ExperienceItem[]);

export interface IntakeContextType {
  intake: IntakeData;
  updateField: (field: IntakeTextField, value: string) => void;
  setSkills: (updater: SkillsUpdater) => void;
  setExperiences: (updater: ExperiencesUpdater) => void;
  /** Replace everything at once (used when loading a saved portfolio). */
  replaceIntake: (data: unknown) => void;
}

/* ---------- Portfolio config ---------- */
export interface PortfolioSection {
  id: number;
  title: string;
  enabled: boolean;
}

export interface PortfolioToggles {
  showStars: boolean;
  showBadges: boolean;
  showContactForm: boolean;
  darkByDefault: boolean;
}

export interface PortfolioConfig {
  sections: PortfolioSection[];
  projectCount: number;
  toggles: PortfolioToggles;
  /** Hex colors, e.g. "#F59E0B". Sent to the backend as-is. */
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
}

export interface PortfolioConfigContextType {
  config: PortfolioConfig;
  setConfig: Dispatch<SetStateAction<PortfolioConfig>>;
  /** Replace everything at once (used when loading a saved portfolio). */
  replaceConfig: (data: unknown) => void;
}

/* ---------- GitHub fetcher ---------- */
export interface Repository {
  name: string;
  language: string;
  stars: number;
  /** https://github.com/<user>/<repo> */
  url: string;
  description: string;
}

export interface GithubStat {
  label: string;
  value: string;
}

/* ---------- Live structure ---------- */
export interface Project {
  name: string;
  stars: number;
  tech: string;
}

export interface SkillGroup {
  category: string;
  skills: string[];
}

export interface ContactLink {
  icon: string;
  title: string;
  sub: string;
  href: string;
  external: boolean;
  breakAll?: boolean;
}

export interface SectionProps {
  number: number;
  projectCount: number;
  toggles: PortfolioToggles;
}

/* ---------- Welcome banner ---------- */
export interface WelcomeUser {
  name: string;
  handle: string;
}

/* ---------- Auth ---------- */
export interface ForgotPasswordState {
  email?: string;
  /** Carried from "verify passcode" to "new password" (never stored on disk). */
  passcode?: string;
}

export type UserRole = "user" | "admin";

/** Matches what the backend returns for a user (no password data, ever). */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  githubUrl: string;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/* ---------- Portfolio (as returned by /api/v1/portfolio) ---------- */
export type PortfolioStatus = "draft" | "generated" | "published";

export type GenerationStatus = "idle" | "generating" | "completed" | "failed";

export interface PortfolioGeneration {
  status: GenerationStatus;
  error: string;
  startedAt: string | null;
  finishedAt: string | null;
}

export interface PortfolioDto {
  id: string;
  title: string;
  status: PortfolioStatus;
  generation?: PortfolioGeneration;
  intake: IntakeData;
  config: PortfolioConfig;
  repositories: Repository[];
  generated: {
    generatedAt: string;
    summary: string;
    /** true = built-in template (the server has no AI key) */
    isFallback: boolean;
    /** false = the AI output ignored the chosen colors */
    usesThemeColors: boolean;
  } | null;
  /** A complete, sandbox-safe HTML page. Present on generate/get/update responses. */
  document?: string;
  slug: string | null;
  isPublished: boolean;
  /** Public shareable link, only while published. */
  liveUrl: string | null;
  publishedAt: string | null;
  /** Generated again after the last deploy: the live site is behind. */
  hasUnpublishedChanges: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PortfolioContextType {
  portfolio: PortfolioDto | null;
  generating: boolean;
  generateError: string | null;
  generate: () => Promise<boolean>;
  refreshPortfolio: (id?: string) => Promise<PortfolioDto | null>;
}