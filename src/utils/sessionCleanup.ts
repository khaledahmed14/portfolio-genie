/**
 * Drafts (intake, customization, GitHub data, current portfolio) live in the
 * browser. When someone else signs in on the same browser, or the user logs out,
 * they must not see the previous person's data. Each store registers a reset
 * function here, and the auth layer calls them all.
 */
type Resetter = () => void;
const resetters = new Set<Resetter>();

export function registerDraftResetter(fn: Resetter): () => void {
  resetters.add(fn);
  return () => {
    resetters.delete(fn);
  };
}

export function resetAllDrafts(): void {
  resetters.forEach((fn) => fn());
}

const LAST_USER_KEY = "pg-last-user-id";

/** Call after every successful sign-in / session check. */
export function adoptUserId(userId: string): void {
  try {
    const previous = localStorage.getItem(LAST_USER_KEY);
    if (previous && previous !== userId) resetAllDrafts();
    localStorage.setItem(LAST_USER_KEY, userId);
  } catch {
    /* storage unavailable */
  }
}
