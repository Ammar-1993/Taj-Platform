const CHUNK_RELOAD_STORAGE_KEY = "taj_chunk_reload_ts";
const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

/**
 * Detects transient Webpack / Next.js dynamic chunk load failures caused by
 * stale HTML referencing JS hashes from an older deployment during a rollout.
 */
export function isChunkLoadError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;

  const err = error as { name?: unknown; message?: unknown };
  const name = typeof err.name === "string" ? err.name : "";
  const message = typeof err.message === "string" ? err.message : "";

  if (name === "ChunkLoadError") return true;

  return (
    /Loading (?:CSS )?chunk [\w./-]+ failed/i.test(message) ||
    /Failed to fetch dynamically imported module/i.test(message) ||
    /Importing a module script failed/i.test(message)
  );
}

/**
 * Performs a single cooldown-guarded hard reload when a deployment-skew
 * ChunkLoadError occurs, preventing infinite reload loops and avoiding
 * exposing error boundary UI to users or search crawlers.
 */
export function tryRecoverFromChunkError(
  error: unknown,
  reloadFn: () => void = () => window.location.reload()
): boolean {
  if (typeof window === "undefined" || !isChunkLoadError(error)) {
    return false;
  }

  try {
    const now = Date.now();
    const rawLast = window.sessionStorage.getItem(CHUNK_RELOAD_STORAGE_KEY);
    const lastReload = rawLast ? Number(rawLast) : 0;

    if (Number.isFinite(lastReload) && lastReload > 0 && now - lastReload < CHUNK_RELOAD_COOLDOWN_MS) {
      return false;
    }

    window.sessionStorage.setItem(CHUNK_RELOAD_STORAGE_KEY, String(now));
    reloadFn();
    return true;
  } catch {
    return false;
  }
}
