import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { AUCTION_SNAPSHOT_SCHEMA_VERSION, IndexedDbAuctionStore } from "../src/career-store";

type AuctionSession = {
  readonly phase: "READY" | "LOT_OPEN" | "RTM_PENDING" | "COMPLETED";
  readonly version: number;
  readonly currentPlayerId: string | null;
  readonly purseLakhs: number;
  readonly eventCommands: readonly string[];
};

describe("IndexedDbAuctionStore integration", () => {
  const store = new IndexedDbAuctionStore<AuctionSession>();
  beforeEach(async () => {
    await store.delete("auction-a");
    await store.delete("auction-b");
  });

  it("round-trips an in-progress lot, lists newest first and deletes snapshots", async () => {
    const first = {
      id: "auction-a", schemaVersion: AUCTION_SNAPSHOT_SCHEMA_VERSION, engineVersion: "0.1.0",
      updatedAt: "2026-12-06T10:00:00.000Z",
      state: { phase: "LOT_OPEN" as const, version: 4, currentPlayerId: "p-1", purseLakhs: 12_000, eventCommands: ["NOMINATE", "BID"] },
    };
    const second = {
      ...first, id: "auction-b", updatedAt: "2026-12-06T11:00:00.000Z",
      state: { phase: "RTM_PENDING" as const, version: 6, currentPlayerId: "p-2", purseLakhs: 11_500, eventCommands: ["NOMINATE", "BID", "CLOSE_LOT"] },
    };
    await Promise.all([store.save(first), store.save(second)]);
    expect(await store.load("auction-a")).toEqual(first);
    expect(await store.list()).toEqual([
      { id: "auction-b", updatedAt: second.updatedAt },
      { id: "auction-a", updatedAt: first.updatedAt },
    ]);
    await store.delete("auction-a");
    expect(await store.load("auction-a")).toBeNull();
    expect((await store.list()).map((item) => item.id)).toEqual(["auction-b"]);
  });

  it("upgrades an existing version-one career database without losing career saves", async () => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.deleteDatabase("ipl-franchise-manager");
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error ?? new Error("Could not reset test database"));
    });
    const legacyDb = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("ipl-franchise-manager", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("careers", { keyPath: "id" });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("Could not create legacy database"));
    });
    legacyDb.close();

    const snapshot = {
      id: "auction-migration", schemaVersion: AUCTION_SNAPSHOT_SCHEMA_VERSION,
      engineVersion: "0.1.0", updatedAt: "2026-12-06T13:00:00.000Z",
      state: { phase: "LOT_OPEN" as const, version: 2, currentPlayerId: "p-3", purseLakhs: 9_000, eventCommands: ["NOMINATE"] },
    };
    await store.save(snapshot);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("ipl-franchise-manager", 2);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("Could not inspect upgraded database"));
    });
    expect(db.objectStoreNames.contains("careers")).toBe(true);
    expect(db.objectStoreNames.contains("auctions")).toBe(true);
    db.close();
    expect(await store.load("auction-migration")).toEqual(snapshot);
  });

  it("creates the auctions object store alongside the existing careers store", async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("ipl-franchise-manager", 2);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("Could not inspect database schema"));
    });
    expect(db.objectStoreNames.contains("careers")).toBe(true);
    expect(db.objectStoreNames.contains("auctions")).toBe(true);
    db.close();
  });

  it("fails clearly when IndexedDB is unavailable", async () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, "indexedDB");
    Object.defineProperty(globalThis, "indexedDB", { configurable: true, value: undefined });
    try {
      await expect(store.load("missing")).rejects.toThrow(/IndexedDB is unavailable/);
    } finally {
      if (descriptor) Object.defineProperty(globalThis, "indexedDB", descriptor);
    }
  });
});
