import { api } from "./apiClient";
import type {
  ExperienceItem,
  IntakeData,
  PortfolioConfig,
  PortfolioDto,
  Repository,
} from "../types/portfolio";

/* Paths, methods and bodies match backend/routes/portfolioRoutes.js + validators/portfolioValidator.js.
 * Every endpoint needs the session cookie; a 401 triggers the app-wide "session expired" flow. */

export interface PortfolioPayload {
  intake: IntakeData;
  config: PortfolioConfig;
  repositories: Repository[];
}

export interface EnrichIntakeInput {
  name: string;
  title: string;
  skills: string[];
  repositories: Repository[];
}

export interface EnrichIntakeResponse {
  bio: string;
  repositories: Repository[];
}

export interface ParsedCvData {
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

// Generating calls an AI model. The server allows it up to 60 s, so wait longer than that.
const GENERATE_TIMEOUT_MS = 3000_000;

/** POST /portfolio/enrich-intake -> { bio, repositories } */
export async function enrichIntake(payload: EnrichIntakeInput): Promise<EnrichIntakeResponse> {
  const { data } = await api.post<EnrichIntakeResponse>("/portfolio/enrich-intake", payload, {
    timeoutMs: GENERATE_TIMEOUT_MS,
  });
  return data;
}

/** POST /portfolio/parse-cv -> extracts structured intake data from a PDF CV */
export async function parseCvPdf(fileBase64: string): Promise<ParsedCvData> {
  const { data } = await api.post<ParsedCvData>(
    "/portfolio/parse-cv",
    { fileBase64 },
    { timeoutMs: GENERATE_TIMEOUT_MS }
  );
  return data;
}

/** POST /portfolio  { intake, config, repositories } -> 201 { portfolio } */
export async function createPortfolio(payload: PortfolioPayload): Promise<PortfolioDto> {
  const { data } = await api.post<{ portfolio: PortfolioDto }>("/portfolio", payload);
  return data.portfolio;
}

/** GET /portfolio -> { portfolios } (newest first, without the HTML document) */
export async function listPortfolios(): Promise<PortfolioDto[]> {
  const { data } = await api.get<{ portfolios: PortfolioDto[] }>("/portfolio");
  return data.portfolios;
}

/** GET /portfolio/:id -> { portfolio } (includes `document` when generated) */
export async function getPortfolio(id: string): Promise<PortfolioDto> {
  const { data } = await api.get<{ portfolio: PortfolioDto }>(`/portfolio/${id}`);
  return data.portfolio;
}

/** PUT /portfolio/:id  { intake?, config?, repositories? } -> { portfolio } (never touches the live site) */
export async function updatePortfolio(id: string, payload: PortfolioPayload): Promise<PortfolioDto> {
  const { data } = await api.put<{ portfolio: PortfolioDto }>(`/portfolio/${id}`, payload);
  return data.portfolio;
}

/** POST /portfolio/:id/generate -> { portfolio } with a fresh `document` */
export async function generatePortfolio(id: string): Promise<PortfolioDto> {
  const { data } = await api.post<{ portfolio: PortfolioDto }>(`/portfolio/${id}/generate`, undefined, {
    timeoutMs: GENERATE_TIMEOUT_MS,
  });
  return data.portfolio;
}

/** POST /portfolio/:id/publish -> { portfolio } with `liveUrl`. Used for the first deploy and every re-deploy. */
export async function publishPortfolio(id: string): Promise<PortfolioDto> {
  const { data } = await api.post<{ portfolio: PortfolioDto }>(`/portfolio/${id}/publish`);
  return data.portfolio;
}

/** POST /portfolio/:id/unpublish -> { portfolio } (the link stops working; re-deploying restores the same link) */
export async function unpublishPortfolio(id: string): Promise<PortfolioDto> {
  const { data } = await api.post<{ portfolio: PortfolioDto }>(`/portfolio/${id}/unpublish`);
  return data.portfolio;
}

/** DELETE /portfolio/:id */
export async function deletePortfolio(id: string): Promise<void> {
  await api.delete(`/portfolio/${id}`);
}