import { API_URL } from "../config/env";

/**
 * One place for every backend call.
 *  - Always sends cookies (`credentials: "include"`): the session is an HttpOnly cookie.
 *  - Unwraps the backend envelope { status, message, data }.
 *  - Turns every failure into an ApiError whose `message` is safe to show to the user.
 *  - Tells the app when a protected call comes back 401 (session ended).
 */

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface Envelope<T> {
  status?: string;
  message?: string;
  data?: T;
}

export interface ApiResult<T> {
  data: T;
  message: string;
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  /** Abort after this many ms (default 30 s). */
  timeoutMs?: number;
  signal?: AbortSignal;
  /**
   * Call the app-wide "session expired" handler on 401 (default true).
   * Login / register / "who am I" pass false, because a 401 there is an expected answer.
   */
  handleUnauthorized?: boolean;
}

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export async function apiRequest<T = void>(
  path: string,
  options: RequestOptions = {}
): Promise<ApiResult<T>> {
  const {
    method = "GET",
    body,
    timeoutMs = 3000_000,
    signal,
    handleUnauthorized = true,
  } = options;

  const controller = new AbortController();
  let timedOut = false;
  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const forwardAbort = (): void => controller.abort();
  signal?.addEventListener("abort", forwardAbort, { once: true });

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      credentials: "include",
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    if (signal?.aborted) throw err; // the caller cancelled on purpose
    throw new ApiError(
      timedOut
        ? "The server took too long to respond. Please try again."
        : "Can't reach the server. Check your connection and try again.",
      0
    );
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener("abort", forwardAbort);
  }

  let envelope: Envelope<T> | null = null;
  try {
    envelope = (await response.json()) as Envelope<T>;
  } catch {
    envelope = null; // empty or non-JSON body
  }

  if (!response.ok) {
    if (response.status === 401 && handleUnauthorized) unauthorizedHandler?.();
    throw new ApiError(
      envelope?.message || `Request failed (${response.status}). Please try again.`,
      response.status
    );
  }

  return { data: envelope?.data as T, message: envelope?.message ?? "" };
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "GET" }),
  post: <T = void>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "POST", body: body ?? {} }),
  put: <T>(path: string, body: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "PUT", body }),
  delete: <T = void>(path: string, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "DELETE" }),
};

export function errorMessage(err: unknown, fallback = "Something went wrong. Please try again."): string {
  return err instanceof ApiError || err instanceof Error ? err.message || fallback : fallback;
}
