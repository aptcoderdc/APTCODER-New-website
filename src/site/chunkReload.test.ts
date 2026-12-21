import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isChunkLoadError, listenForStaleChunks, reloadForNewVersion } from "./chunkReload";

describe("isChunkLoadError", () => {
  it.each([
    "Failed to fetch dynamically imported module: https://newweb.aptcoder.com/assets/_slug-abc.js",
    "error loading dynamically imported module: https://newweb.aptcoder.com/assets/_slug-abc.js",
    "Importing a module script failed.",
    "Unable to preload CSS for /assets/styles-abc.css",
  ])("recognises %s", (message) => {
    expect(isChunkLoadError(new TypeError(message))).toBe(true);
  });

  it("ignores other errors", () => {
    expect(isChunkLoadError(new Error("Cannot read properties of undefined"))).toBe(false);
    expect(isChunkLoadError(null)).toBe(false);
    expect(isChunkLoadError("Importing a module script failed.")).toBe(false);
  });
});

describe("reloadForNewVersion", () => {
  const reload = vi.fn();
  beforeEach(() => {
    sessionStorage.clear();
    reload.mockReset();
    vi.stubGlobal("location", { ...window.location, reload });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("reloads once, then not again within 10 seconds, then again later", () => {
    expect(reloadForNewVersion(1_000_000)).toBe(true);
    expect(reloadForNewVersion(1_005_000)).toBe(false);
    expect(reloadForNewVersion(1_011_000)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it("reloads on Vite's preload error and stops the default error", () => {
    const stop = listenForStaleChunks();
    const event = new Event("vite:preloadError", { cancelable: true });
    window.dispatchEvent(event);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
    stop();
  });
});
