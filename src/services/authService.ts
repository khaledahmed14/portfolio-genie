import { api } from "./apiClient";
import type { AuthUser } from "../types/portfolio";

/* Every path and field below matches backend/routes/authRoutes.js + validators/authValidator.js */

// A 401 from these calls is a normal answer ("wrong password", "not signed in"),
// not an expired session, so they must not trigger the app-wide logout.
const EXPECTED_401 = { handleUnauthorized: false } as const;

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  githubUrl?: string;
}

export interface GithubAuthInput {
  githubUrl: string;
  name?: string;
  email?: string;
}

/** POST /auth/register  { name, email, password, rePassword, githubUrl? } -> 201 { user } + session cookie */
export async function register(input: RegisterInput): Promise<AuthUser> {
  const payload: Record<string, string> = {
    name: input.name.trim(),
    email: input.email.trim(),
    password: input.password,
    rePassword: input.confirmPassword,
  };
  if (input.githubUrl?.trim()) {
    payload.githubUrl = input.githubUrl.trim();
  }
  const { data } = await api.post<{ user: AuthUser }>(
    "/auth/register",
    payload,
    EXPECTED_401
  );
  return data.user;
}

/** POST /auth/login  { email, password } -> 200 { user } + session cookie */
export async function login(email: string, password: string): Promise<AuthUser> {
  const { data } = await api.post<{ user: AuthUser }>(
    "/auth/login",
    { email: email.trim(), password },
    EXPECTED_401
  );
  return data.user;
}

/** POST /auth/github  { githubUrl, name?, email? } -> 200 { user } + session cookie */
export async function githubAuth(input: GithubAuthInput): Promise<AuthUser> {
  const payload: Record<string, string> = {
    githubUrl: input.githubUrl.trim(),
  };
  if (input.name?.trim()) payload.name = input.name.trim();
  if (input.email?.trim()) payload.email = input.email.trim();

  const { data } = await api.post<{ user: AuthUser }>(
    "/auth/github",
    payload,
    EXPECTED_401
  );
  return data.user;
}

/** POST /auth/logout  -> clears the session cookie */
export async function logout(): Promise<void> {
  await api.post("/auth/logout", undefined, EXPECTED_401);
}

/** GET /users/me  -> the signed-in user, or throws ApiError(401) */
export async function getCurrentUser(signal?: AbortSignal): Promise<AuthUser> {
  const { data } = await api.get<AuthUser>("/users/me", { ...EXPECTED_401, signal });
  return data;
}

/**
 * POST /auth/forgot-password  { email }
 * Always answers 200 with the same message, whether or not the account exists.
 */
export async function forgotPassword(email: string): Promise<string> {
  const { message } = await api.post("/auth/forgot-password", { email: email.trim() }, EXPECTED_401);
  return message;
}

/** POST /auth/verify-passcode  { email, passcode } (6 digits). Does not use the code up. */
export async function verifyPasscode(email: string, passcode: string): Promise<void> {
  await api.post("/auth/verify-passcode", { email: email.trim(), passcode: passcode.trim() }, EXPECTED_401);
}

export interface ResetPasswordInput {
  email: string;
  passcode: string;
  newPassword: string;
  confirmPassword: string;
}

/** POST /auth/reset-password  { email, passcode, newPassword, rePassword } */
export async function resetPassword(input: ResetPasswordInput): Promise<void> {
  await api.post(
    "/auth/reset-password",
    {
      email: input.email.trim(),
      passcode: input.passcode.trim(),
      newPassword: input.newPassword,
      rePassword: input.confirmPassword,
    },
    EXPECTED_401
  );
}