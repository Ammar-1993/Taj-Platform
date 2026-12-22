import {
  isChunkLoadError,
  tryRecoverFromChunkError,
} from "../chunkErrorRecovery";

describe("chunkErrorRecovery", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("detects Webpack ChunkLoadError and dynamic ESM import failures", () => {
    const webpackErr = new Error("Loading chunk 4821 failed.");
    webpackErr.name = "ChunkLoadError";
    expect(isChunkLoadError(webpackErr)).toBe(true);

    expect(
      isChunkLoadError(
        new Error("Failed to fetch dynamically imported module: /_next/static/chunks/123.js")
      )
    ).toBe(true);

    expect(isChunkLoadError(new Error("Regular business logic failure"))).toBe(
      false
    );
    expect(isChunkLoadError(null)).toBe(false);
  });

  it("reloads at most once within the 15-second cooldown window", () => {
    const reloadSpy = jest.fn();
    const chunkErr = new Error("Loading chunk app/page-123 failed.");

    expect(tryRecoverFromChunkError(chunkErr, reloadSpy)).toBe(true);
    expect(reloadSpy).toHaveBeenCalledTimes(1);

    // Immediate second failure within cooldown must NOT loop-reload
    expect(tryRecoverFromChunkError(chunkErr, reloadSpy)).toBe(false);
    expect(reloadSpy).toHaveBeenCalledTimes(1);
  });
});
