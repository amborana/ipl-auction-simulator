const DEFAULT_ATTEMPTS = 5;

export function isValidZipArchive(bytes) {
  const buffer = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
  if (buffer.length < 4) return false;
  const signature = buffer.subarray(0, 4).toString("hex");
  return signature === "504b0304" || signature === "504b0506" || signature === "504b0708";
}

export async function downloadZipWithRetry(url, {
  fetchImpl = fetch,
  maxAttempts = DEFAULT_ATTEMPTS,
  delayMs = 1_000,
  timeoutMs = 60_000,
} = {}) {
  if (!Number.isSafeInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 10) {
    throw new Error("maxAttempts must be an integer from 1 to 10");
  }
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetchImpl(url, {
        headers: {
          Accept: "application/zip, application/octet-stream;q=0.9, */*;q=0.8",
          "User-Agent": "IPL-Auction-Simulator/1.0 (internal data ingestion)",
        },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) throw new Error("Cricsheet download failed: HTTP " + response.status);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (!isValidZipArchive(bytes)) {
        throw new Error("Cricsheet response is not a valid ZIP archive (received " + bytes.length + " bytes)");
      }
      return bytes;
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts) await new Promise((resolve) => setTimeout(resolve, delayMs * (2 ** (attempt - 1))));
    }
  }
  throw new Error("Cricsheet ZIP download failed after " + maxAttempts + " attempts", { cause: lastError });
}
