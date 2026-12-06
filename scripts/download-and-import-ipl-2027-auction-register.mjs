#!/usr/bin/env node
/**
 * Download and ingest the official IPL 2027 final auction list.
 * Requires poppler-utils (pdftotext) to preserve the PDF's table row layout.
 */
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseAuctionRegisterText, reconcilePlayerIdentities } from "./parse-ipl-auction-register.mjs";

const sourceUrl = "https://www.iplt20.com/cms/files/jot2qw8s50z1/1C2rzkzPKzoAooxX6DUxJ2/98f575a1549feb25c4834476e1cfd4cb/TATA_IPL_2027_Auction_List_3rd_December.pdf";
const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const prototypeRoot = join(projectRoot, "prototype");
const pdfPathDir = await mkdtemp(join(tmpdir(), "ipl-2027-auction-"));
const pdfPath = join(pdfPathDir, "official-auction-list.pdf");
const textPath = join(pdfPathDir, "official-auction-list.txt");
const outputPath = join(prototypeRoot, "src/data/ipl-2027-auction-register.json");
const aliasesPath = join(prototypeRoot, "src/data/ipl-2027-player-identity-aliases.json");
const playerDataPath = join(prototypeRoot, "src/data/ipl-player-seasons.json");

try {
  console.log("Downloading official IPL 2027 final auction list...");
  const response = await fetch(sourceUrl);
  if (!response.ok) throw new Error("Official auction-list download failed: HTTP " + response.status);
  const pdfBytes = new Uint8Array(await response.arrayBuffer());
  if (pdfBytes.byteLength < 10_000 || String.fromCharCode(...pdfBytes.slice(0, 4)) !== "%PDF") {
    throw new Error("Downloaded auction-list document is not a valid PDF");
  }
  await writeFile(pdfPath, pdfBytes);
  const text = execFileSync("pdftotext", ["-layout", "-nopgbrk", pdfPath, "-"], {
    encoding: "utf8", maxBuffer: 20 * 1024 * 1024,
  });
  await writeFile(textPath, text, "utf8");
  const parsed = parseAuctionRegisterText(text, { expectedCount: 282 });
  const playerDataset = JSON.parse(await readFile(playerDataPath, "utf8"));
  const aliases = JSON.parse(await readFile(aliasesPath, "utf8"));
  const reconciled = reconcilePlayerIdentities(parsed, playerDataset.playerSeasonRecords ?? [], aliases);
  const counts = reconciled.reduce((result, player) => {
    result.classification[player.classification] = (result.classification[player.classification] ?? 0) + 1;
    result.specialism[player.specialism] = (result.specialism[player.specialism] ?? 0) + 1;
    result.identity[player.identity.status] = (result.identity[player.identity.status] ?? 0) + 1;
    return result;
  }, { classification: {}, specialism: {}, identity: {} });
  const output = {
    datasetVersion: 1,
    competition: "TATA IPL",
    season: 2027,
    sourceDocumentDate: "2026-12-03",
    importedAt: new Date().toISOString(),
    source: { name: "Official IPL auction list", url: sourceUrl, licence: "Official source; rights/terms review required before redistribution" },
    recordCount: reconciled.length,
    counts,
    players: reconciled,
  };
  await mkdir(join(prototypeRoot, "src/data"), { recursive: true });
  await writeFile(outputPath, JSON.stringify(output, null, 2) + "\n");
  console.log("Imported " + reconciled.length + " official players to " + outputPath);
  console.log("Identity reconciliation:", JSON.stringify(counts.identity));
} finally {
  await rm(pdfPathDir, { recursive: true, force: true });
}
