#!/usr/bin/env node
/**
 * Downloads the official Cricsheet IPL JSON archive, extracts it, and imports
 * season-scoped player batting/bowling aggregates into the prototype.
 */
import { execFileSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const archiveUrl = "https://cricsheet.org/downloads/ipl_json.zip";
const workDir = await mkdtemp(join(tmpdir(), "ipl-cricsheet-"));
const archivePath = join(workDir, "ipl_json.zip");
const extractDir = join(workDir, "matches");
await (await import("node:fs/promises")).mkdir(extractDir, { recursive: true });

try {
  console.log("Downloading the Cricsheet IPL JSON archive…");
  const response = await fetch(archiveUrl);
  if (!response.ok) throw new Error("Cricsheet download failed: HTTP " + response.status);
  await writeFile(archivePath, new Uint8Array(await response.arrayBuffer()));

  console.log("Extracting match files…");
  if (process.platform === "win32") {
    execFileSync("powershell.exe", [
      "-NoProfile", "-NonInteractive", "-Command",
      "Expand-Archive -LiteralPath '" + archivePath.replace(/'/g, "''") + "' -DestinationPath '" + extractDir.replace(/'/g, "''") + "' -Force",
    ], { stdio: "inherit" });
  } else {
    execFileSync("unzip", ["-q", "-o", archivePath, "-d", extractDir], { stdio: "inherit" });
  }

  const importer = fileURLToPath(new URL("./import-cricsheet-ipl.mjs", import.meta.url));
  execFileSync(process.execPath, [importer, extractDir], { stdio: "inherit", cwd: resolve(".") });
  const scorecardValidator = fileURLToPath(new URL("./validate-cricsheet-scorecard.mjs", import.meta.url));
  execFileSync(process.execPath, [scorecardValidator, extractDir], { stdio: "inherit", cwd: resolve(".") });
  console.log("Real IPL season statistics are ready. Restart the Vite dev server if it was already running.");
} finally {
  await rm(workDir, { recursive: true, force: true });
}
