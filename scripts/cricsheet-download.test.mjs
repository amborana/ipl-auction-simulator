import { describe, expect, it } from "vitest";
import { downloadZipWithRetry, isValidZipArchive } from "./cricsheet-download.mjs";

const zipHeader = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00]);

describe("Cricsheet archive download boundary", () => {
  it("recognises ZIP local-file, empty-archive and spanning signatures", () => {
    expect(isValidZipArchive(zipHeader)).toBe(true);
    expect(isValidZipArchive(Buffer.from([0x50, 0x4b, 0x05, 0x06, 0, 0, 0, 0]))).toBe(true);
    expect(isValidZipArchive(Buffer.from([0x50, 0x4b, 0x07, 0x08, 0, 0, 0, 0]))).toBe(true);
    expect(isValidZipArchive(Buffer.from("<html>rate limited</html>"))).toBe(false);
    expect(isValidZipArchive(Buffer.alloc(0))).toBe(false);
  });

  it("sends an archive-preferred Accept header and an identifiable User-Agent", async () => {
    let receivedHeaders;
    await downloadZipWithRetry("https://example.test/archive.zip", {
      maxAttempts: 1,
      delayMs: 0,
      fetchImpl: async (_url, options) => {
        receivedHeaders = options.headers;
        return { ok: true, status: 200, arrayBuffer: async () => zipHeader };
      },
    });
    expect(receivedHeaders).toEqual({
      Accept: "application/zip, application/octet-stream;q=0.9, */*;q=0.8",
      "User-Agent": "IPL-Auction-Simulator/1.0 (internal data ingestion)",
    });
  });

  it("retries a truncated or non-ZIP response and returns the first valid archive", async () => {
    let attempts = 0;
    const bytes = await downloadZipWithRetry("https://example.test/archive.zip", {
      maxAttempts: 3,
      delayMs: 0,
      fetchImpl: async () => {
        attempts += 1;
        const body = attempts === 1 ? Buffer.from("Bad Gateway") : zipHeader;
        return { ok: true, status: 200, arrayBuffer: async () => body };
      },
    });
    expect(attempts).toBe(2);
    expect(bytes).toEqual(zipHeader);
  });

  it("fails clearly after repeated invalid responses", async () => {
    await expect(downloadZipWithRetry("https://example.test/archive.zip", {
      maxAttempts: 2,
      delayMs: 0,
      fetchImpl: async () => ({ ok: true, status: 200, arrayBuffer: async () => Buffer.from("not a zip") }),
    })).rejects.toThrow(/failed after 2 attempts/);
  });

  it("does not retry a successful HTTP status with invalid input indefinitely", async () => {
    await expect(downloadZipWithRetry("https://example.test/archive.zip", {
      maxAttempts: 1,
      delayMs: 0,
      fetchImpl: async () => ({ ok: false, status: 503, arrayBuffer: async () => Buffer.alloc(0) }),
    })).rejects.toThrow(/HTTP 503/);
  });
});
