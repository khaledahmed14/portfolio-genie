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
import type { GithubStat, Repository } from "../types/portfolio";
import {
  fetchGithubProfile,
  githubKey,
  MAX_REPOSITORIES,
} from "../services/githubService";
import type { GithubProfileData } from "../services/githubService";
import { registerDraftResetter } from "../utils/sessionCleanup";

/**
 * The GitHub profile is fetched ONCE and shared by the Intake card, the Customize
 * settings, the live preview and the "generate" request. (Before, each of them
 * fetched on its own, which burns GitHub's 60-requests-per-hour limit and left
 * the repositories out of reach of the backend call.)
 */

interface Cached {
  key: string;
  name: string;
  avatarUrl: string;
  repositories: Repository[];
  stats: GithubStat[];
}

interface GithubDataContextType {
  cached: Cached | null;
  loadingKey: string | null;
  error: { key: string; message: string } | null;
  /** Fetch (or reuse) the profile. Concurrent calls for the same profile share one request. */
  load: (
    profileUrl: string,
    options?: { force?: boolean }
  ) => Promise<GithubProfileData>;
  /** Seed from a saved portfolio, without calling GitHub. */
  seed: (profileUrl: string, repositories: Repository[]) => void;
}

const STORAGE_KEY = "github-data-v1";

function loadStored(): Cached | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<Cached>;
    if (
      typeof v.key === "string" &&
      Array.isArray(v.repositories) &&
      Array.isArray(v.stats)
    ) {
      return {
        key: v.key,
        name: typeof v.name === "string" ? v.name : "",
        avatarUrl: typeof v.avatarUrl === "string" ? v.avatarUrl : "",
        repositories: v.repositories,
        stats: v.stats,
      };
    }
  } catch {
    /* ignore corrupt storage */
  }
  return null;
}

const GithubDataContext = createContext<GithubDataContextType | undefined>(undefined);

export function GithubDataProvider({ children }: { children: ReactNode }) {
  const [cached, setCached] = useState<Cached | null>(loadStored);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [error, setError] = useState<{ key: string; message: string } | null>(null);

  const cachedRef = useRef<Cached | null>(cached);
  const inflight = useRef>>(new Map());

  const store = useCallback((next: Cached | null) => {
    cachedRef.current = next;
    setCached(next);
    try {
      if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage unavailable */
    }
  }, []);

  useEffect(
    () =>
      registerDraftResetter(() => {
        inflight.current.clear();
        store(null);
        setError(null);
        setLoadingKey(null);
      }),
    [store]
  );

  const load = useCallback<GithubDataContextType["load"]>(
    (profileUrl, options) => {
      const key = githubKey(profileUrl);
      if (!key) {
        return Promise.reject(
          new Error("Please enter a valid GitHub profile URL or username.")
        );
      }
      if (!options?.force && cachedRef.current?.key === key) {
        return Promise.resolve({
          name: cachedRef.current.name,
          avatarUrl: cachedRef.current.avatarUrl,
          repositories: cachedRef.current.repositories,
          stats: cachedRef.current.stats,
        });
      }

      const running = inflight.current.get(key);
      if (running) return running;

      const request = (async () => {
        setLoadingKey(key);
        setError(null);
        try {
          const data = await fetchGithubProfile(profileUrl);
          store({ key, ...data });
          return data;
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Could not load GitHub projects.";
          setError({ key, message });
          throw err;
        } finally {
          inflight.current.delete(key);
          setLoadingKey((k) => (k === key ? null : k));
        }
      })();

      inflight.current.set(key, request);
      return request;
    },
    [store]
  );

  const seed = useCallback<GithubDataContextType["seed"]>(
    (profileUrl, repositories) => {
      const key = githubKey(profileUrl);
      if (!key || cachedRef.current?.key === key) return;
      store({
        key,
        name: "",
        avatarUrl: "",
        repositories: repositories.slice(0, MAX_REPOSITORIES),
        stats: [],
      });
    },
    [store]
  );

  const value = useMemo(
    () => ({ cached, loadingKey, error, load, seed }),
    [cached, loadingKey, error, load, seed]
  );

  return <GithubDataContext.Provider value={value}>{children}</GithubDataContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useGithubData(): GithubDataContextType {
  const ctx = useContext(GithubDataContext);
  if (!ctx) throw new Error("useGithubData must be used inside <GithubDataProvider>");
  return ctx;
}

/** What we know about ONE profile URL (empty if the cache belongs to a different profile). */
// eslint-disable-next-line react-refresh/only-export-components
export function useGithubFor(profileUrl: string) {
  const { cached, loadingKey, error } = useGithubData();
  const key = githubKey(profileUrl);
  const matches = key !== null && cached?.key === key;
  return {
    loaded: matches,
    name: matches ? cached.name : "",
    avatarUrl: matches ? cached.avatarUrl : "",
    repositories: matches ? cached.repositories : [],
    stats: matches ? cached.stats : [],
    loading: key !== null && loadingKey === key,
    error: key !== null && error?.key === key ? error.message : "",
  };
}