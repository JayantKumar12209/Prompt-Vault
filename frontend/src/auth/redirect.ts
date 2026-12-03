/**
 * Where to go after signing in: the page the user originally asked for, but only
 * if it is a same-site path. Anything else (absolute URLs, "//host") falls back to
 * the dashboard so the login page cannot be used as an open redirect.
 */
export function getRedirectTarget(state: unknown): string {
  if (typeof state === "object" && state !== null && "from" in state) {
    const from = (state as { from?: unknown }).from;
    if (typeof from === "string" && from.startsWith("/") && !from.startsWith("//") && !from.startsWith("/\\")) {
      return from;
    }
  }
  return "/";
}
