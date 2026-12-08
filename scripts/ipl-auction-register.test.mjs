import test from "node:test";
import assert from "node:assert/strict";
import { parseAuctionRegisterText, reconcilePlayerIdentities } from "./parse-ipl-auction-register.mjs";

test("parses official player rows, multi-word countries, specialisms and reserve prices", () => {
  const text = [
    "1 1 BA1 Bevon Jacobs New Zealand 06/05/2002 24 BATTER RHB RIGHT ARM Medium Fast 16 0 Capped 200 Jacobs",
    "2 3 UWK1 Andries Gous USA 24/11/1993 33 WICKETKEEPER RHB Associate 50 Gous",
    "3 7 UAL1 Vikalp Tiwari India CSCSCA 24/09/2009 17 ALL-ROUNDER LHB LEFT ARM Slow Orthodox Uncapped 30 Tiwari",
  ].join("\n");
  const players = parseAuctionRegisterText(text, { expectedCount: 3 });
  assert.deepEqual(players.map((p) => p.fullName), ["Bevon Jacobs", "Andries Gous", "Vikalp Tiwari"]);
  assert.deepEqual(players.map((p) => p.country), ["New Zealand", "USA", "India"]);
  assert.deepEqual(players.map((p) => p.specialism), ["BATTER", "WICKET_KEEPER", "ALL_ROUNDER"]);
  assert.deepEqual(players.map((p) => p.classification), ["CAPPED", "ASSOCIATE", "UNCAPPED"]);
  assert.deepEqual(players.map((p) => p.reservePriceLakhs), [200, 50, 30]);
  assert.equal(players[0].registrationId, "ipl-2027-auction-001");
  assert.equal(players[0].iplAppearances, 0);
  assert.equal(players[0].identity, undefined);
  assert.equal(players[1].iplAppearances, null);
});


test("preserves historical IPL appearances and 2026 franchise fields from official rows", () => {
  const text = [
    "1 1 BA1 Bevon Jacobs New Zealand 06/05/2002 24 BATTER RHB RIGHT ARM Medium Fast 16 0 Capped 200 Jacobs",
    "2 1 BA1 Karun Nair India KSCA 06/12/1991 35 BATTER RHB RIGHT ARM Off Spin 10 2 86 DC 2 Capped 75 Nair",
  ].join("\n");
  const players = parseAuctionRegisterText(text, { expectedCount: 2 });
  assert.equal(players[0].iplAppearances, 0);
  assert.equal(players[0].season2026Team, null);
  assert.equal(players[0].season2026Appearances, null);
  assert.equal(players[1].iplAppearances, 86);
  assert.equal(players[1].season2026Team, "DC");
  assert.equal(players[1].season2026Appearances, 2);
});

test("fails closed for missing, duplicate or non-contiguous official serials", () => {
  const one = "1 1 BA1 Bevon Jacobs New Zealand 06/05/2002 24 BATTER RHB Capped 200 Jacobs";
  assert.throws(() => parseAuctionRegisterText(one, { expectedCount: 2 }), /Expected 2/);
  assert.throws(() => parseAuctionRegisterText([one, one].join("\n"), { expectedCount: 2 }), /Duplicate/);
  const serialThree = one.replace(/^1 /, "3 ");
  assert.throws(() => parseAuctionRegisterText([one, serialThree].join("\n"), { expectedCount: 2 }), /contiguous/);
});

test("identity reconciliation only auto-links unique exact matches and keeps ambiguity visible", () => {
  const players = [
    { playerId: "cricsheet-a", name: "Bevon Jacobs" },
    { playerId: "cricsheet-b", name: "Other Player" },
    { playerId: "cricsheet-c", name: "Other Player" },
  ];
  const rows = [
    { listSerial: 1, fullName: "Bevon Jacobs" },
    { listSerial: 2, fullName: "Other Player" },
    { listSerial: 3, fullName: "Unknown Player" },
  ];
  const result = reconcilePlayerIdentities(rows, players);
  assert.deepEqual(result.map((row) => row.identity.status), ["MATCHED_EXACT", "AMBIGUOUS", "REVIEW_REQUIRED"]);
  const noHistory = reconcilePlayerIdentities([{ listSerial: 4, fullName: "New Player", iplAppearances: 0 }], players);
  assert.equal(noHistory[0].identity.status, "NO_HISTORICAL_IPL_APPEARANCE");
  const aliased = reconcilePlayerIdentities([rows[2]], players, { "3": "cricsheet-b" });
  assert.equal(aliased[0].identity.status, "MATCHED_ALIAS");
  assert.throws(() => reconcilePlayerIdentities([rows[2]], players, { "3": "missing-id" }), /unknown Cricsheet player ID/);
});
