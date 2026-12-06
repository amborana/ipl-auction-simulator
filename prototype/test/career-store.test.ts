import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { CAREER_SCHEMA_VERSION, IndexedDbCareerStore } from "../src/career-store";

type CareerState = { purseLakhs: number; signedPlayerIds: string[] };
describe("IndexedDbCareerStore integration", () => {
  const store = new IndexedDbCareerStore<CareerState>();
  beforeEach(async () => {
    await store.delete("career-a");
    await store.delete("career-b");
  });
  it("round-trips, lists newest first and deletes saves", async () => {
    const first = {
      id: "career-a", schemaVersion: CAREER_SCHEMA_VERSION, engineVersion: "0.1.0",
      updatedAt: "2026-12-06T10:00:00.000Z",
      state: { purseLakhs: 12_000, signedPlayerIds: ["p-1"] },
    };
    const second = {
      ...first, id: "career-b", updatedAt: "2026-12-06T11:00:00.000Z",
      state: { purseLakhs: 11_500, signedPlayerIds: ["p-1", "p-2"] },
    };
    await Promise.all([store.save(first), store.save(second)]);
    expect(await store.load("career-a")).toEqual(first);
    expect(await store.list()).toEqual([
      { id: "career-b", updatedAt: second.updatedAt },
      { id: "career-a", updatedAt: first.updatedAt },
    ]);
    await store.delete("career-a");
    expect(await store.load("career-a")).toBeNull();
    expect((await store.list()).map(item => item.id)).toEqual(["career-b"]);
  });
  it("releases database connections after transactions", async () => {
    await store.save({
      id: "career-a", schemaVersion: CAREER_SCHEMA_VERSION, engineVersion: "0.1.0",
      updatedAt: "2026-12-06T12:00:00.000Z",
      state: { purseLakhs: 10_000, signedPlayerIds: [] },
    });
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.deleteDatabase("ipl-franchise-manager");
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error ?? new Error("Database deletion failed"));
      request.onblocked = () => reject(new Error("Career database connection remained open"));
    });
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
