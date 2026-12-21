import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False on the server and during hydration, true afterwards (and straight away on client-side
 * navigation). Lets a page render exactly what was prerendered first, then switch to state that
 * only the browser knows, such as the URL's query string on the static GitHub Pages build.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
