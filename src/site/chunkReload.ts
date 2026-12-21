/*
 * Recovery from a new deploy. Each build gives the code-split page files (e.g. the course page,
 * assets/_slug-<hash>.js) new names and removes the old ones. A tab opened before the deploy, or
 * a cached copy of the old site, then asks for a file that no longer exists, and the page fails
 * with "This page didn't load". TanStack Router reloads once per error message per tab, but
 * Safari's message never names the file, so after the first time it stops; and "Try again" cannot
 * help, because the router keeps the failed import. A full reload fetches the current site.
 */

const RELOAD_KEY = "aptcoder:new-version-reload-at";
/** No second automatic reload within this time, so a broken deploy cannot loop. */
const RELOAD_GUARD_MS = 10_000;

const CHUNK_ERROR_PATTERNS = [
  /Failed to fetch dynamically imported module/i, // Chrome, Edge
  /error loading dynamically imported module/i, // Firefox
  /Importing a module script failed/i, // Safari
  /Unable to preload CSS/i, // Vite's CSS preload helper
  /Loading (CSS )?chunk [\w-]+ failed/i,
];

/** True when an error means a page file from another build could not be loaded. */
export function isChunkLoadError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const { name, message } = error as { name?: unknown; message?: unknown };
  if (name === "ChunkLoadError") return true;
  return typeof message === "string" && CHUNK_ERROR_PATTERNS.some((re) => re.test(message));
}

/**
 * Reloads the page to pick up the current build, unless it already did so in the last few
 * seconds. Returns true when a reload was started.
 */
export function reloadForNewVersion(now: number = Date.now()): boolean {
  if (typeof window === "undefined") return false;
  try {
    const last = Number(window.sessionStorage.getItem(RELOAD_KEY) ?? 0);
    if (now - last < RELOAD_GUARD_MS) return false;
    window.sessionStorage.setItem(RELOAD_KEY, String(now));
  } catch {
    // Storage blocked (private mode): still reload once; the browser keeps no loop going.
  }
  window.location.reload();
  return true;
}

/**
 * Vite fires "vite:preloadError" when a dynamic import's files fail to load. Reloading here
 * recovers before the router ever shows its error page. Returns a cleanup function.
 */
export function listenForStaleChunks(): () => void {
  const onPreloadError = (event: Event) => {
    if (reloadForNewVersion()) event.preventDefault();
  };
  window.addEventListener("vite:preloadError", onPreloadError);
  return () => window.removeEventListener("vite:preloadError", onPreloadError);
}
