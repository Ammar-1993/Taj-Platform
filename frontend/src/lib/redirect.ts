/**
 * Sanitizes a post-login redirect target to prevent Open Redirect vulnerabilities
 * and `/login` redirect loops.
 *
 * Accepts ONLY internal relative paths starting with `/` (not `//`), with no
 * backslashes, control characters, or protocol schemes, and never targeting `/login`.
 */
export function getSafeRedirectPath(
  raw: string | null | undefined,
  fallback = "/dashboard"
): string {
  if (!raw || typeof raw !== "string") {
    return fallback;
  }

  const trimmed = raw.trim();

  // Must start with a single leading slash (rejects "", "https://...", "javascript:...", "//evil.com")
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallback;
  }

  // Reject backslashes, ASCII control chars (CR/LF/TAB/NULL), and protocol schemes
  if (
    trimmed.includes("\\") ||
    /[\x00-\x1F\x7F]/.test(trimmed) ||
    trimmed.includes("://") ||
    /^\/[^?#]*javascript:/i.test(trimmed)
  ) {
    return fallback;
  }

  // Prevent redirect loops back to /login (including /login?... or /login/...)
  if (
    trimmed === "/login" ||
    trimmed.startsWith("/login?") ||
    trimmed.startsWith("/login/")
  ) {
    return fallback;
  }

  return trimmed;
}
