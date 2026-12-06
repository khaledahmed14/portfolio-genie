/** Pages that need a signed-in user. Used to decide where to return to after signing in. */
export const APP_PATHS = ["/intake", "/customize", "/preview"];

export const DEFAULT_AFTER_LOGIN = "/intake";

export function pathAfterLogin(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from;
  return typeof from === "string" && APP_PATHS.includes(from) ? from : DEFAULT_AFTER_LOGIN;
}
