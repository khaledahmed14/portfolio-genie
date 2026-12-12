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
import type { AuthUser } from "../types/portfolio";
import * as authService from "../services/authService";
import type { GithubAuthInput, RegisterInput } from "../services/authService";
import { setUnauthorizedHandler } from "../services/apiClient";
import { adoptUserId, resetAllDrafts } from "../utils/sessionCleanup";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextType {
  user: AuthUser | null;
  /** "loading" only during the very first session check after the page opens. */
  status: AuthStatus;
  /** true when a protected request came back 401 while the user was signed in. */
  sessionExpired: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGithub: (input: GithubAuthInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [sessionExpired, setSessionExpired] = useState<boolean>(false);
  const userRef = useRef<AuthUser | null>(null);

  const adopt = useCallback((next: AuthUser) => {
    adoptUserId(next.id); // clears another person's local drafts, if any
    userRef.current = next;
    setUser(next);
    setStatus("authenticated");
    setSessionExpired(false);
  }, []);

  const drop = useCallback(() => {
    userRef.current = null;
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  // On every page load / refresh: ask the server who we are (the cookie is HttpOnly,
  // so JavaScript cannot read it, the server is the only source of truth).
  useEffect(() => {
    const controller = new AbortController();
    authService
      .getCurrentUser(controller.signal)
      .then(adopt)
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        void err; // 401 = not signed in; network error = treat as signed out, login will explain
        drop();
      });
    return () => controller.abort();
  }, [adopt, drop]);

  // Any protected request that returns 401 ends the session everywhere in the app.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (!userRef.current) return;
      drop();
      setSessionExpired(true);
    });
    return () => setUnauthorizedHandler(null);
  }, [drop]);

  const login = useCallback(
    async (email: string, password: string) => adopt(await authService.login(email, password)),
    [adopt]
  );

  const loginWithGithub = useCallback(
    async (input: GithubAuthInput) => adopt(await authService.githubAuth(input)),
    [adopt]
  );

  const register = useCallback(
    async (input: RegisterInput) => adopt(await authService.register(input)),
    [adopt]
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      // Even if the request failed, leave the UI signed out and wipe local drafts.
      drop();
      setSessionExpired(false);
      resetAllDrafts();
    }
  }, [drop]);

  const value = useMemo<AuthContextType>(
    () => ({ user, status, sessionExpired, login, loginWithGithub, register, logout }),
    [user, status, sessionExpired, login, loginWithGithub, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}