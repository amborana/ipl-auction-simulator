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

  it("upgrades a version-1 database without losing career records", async () => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.deleteDatabase("ipl-franchise-manager");
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error ?? new Error("Could not reset test database"));
      request.onblocked = () => reject(new Error("Database reset was blocked"));
    });

    const legacyRecord = {
      id: "legacy-v1-career", schemaVersion: 1, engineVersion: "0.1.0",
      updatedAt: "2025-01-01T00:00:00.000Z",
      state: { purseLakhs: 12_000, signedPlayerIds: ["p-legacy"] },
    };
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open("ipl-franchise-manager", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("careers", { keyPath: "id" });
      request.onerror = () => reject(request.error ?? new Error("Could not create version-1 database"));
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction("careers", "readwrite");
        transaction.objectStore("careers").put(legacyRecord);
        transaction.oncomplete = () => { db.close(); resolve(); };
        transaction.onerror = () => reject(transaction.error ?? new Error("Could not seed legacy career"));
      };
    });

    expect(await store.load("legacy-v1-career")).toEqual(legacyRecord);
    const upgraded = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("ipl-franchise-manager");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("Could not inspect upgraded database"));
    });
    expect(upgraded.version).toBe(2);
    expect(upgraded.objectStoreNames.contains("careers")).toBe(true);
    expect(upgraded.objectStoreNames.contains("auctions")).toBe(true);
    upgraded.close();
  });


  it("ignores malformed records in the save index", async () => {
    await store.delete("legacy-v1-career");
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("ipl-franchise-manager", 2);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("Could not open test database"));
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction("careers", "readwrite");
      transaction.objectStore("careers").put({ id: "malformed-index-entry", state: {} });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error("Could not write malformed entry"));
    });
    db.close();
    expect(await store.list()).toEqual([]);
  });

  it("rejects a blocked database upgrade and closes the late connection after unblocking", async () => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.deleteDatabase("ipl-franchise-manager");
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error ?? new Error("Could not reset test database"));
    });
    const legacy = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("ipl-franchise-manager", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("careers", { keyPath: "id" });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("Could not open legacy database"));
    });
    await expect(store.load("legacy")).rejects.toThrow(/upgrade is blocked/i);
    legacy.close();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(await store.list()).toEqual([]);
  });

  it("closes the database when a request operation throws synchronously", async () => {
    await expect(store.load(undefined as unknown as string)).rejects.toBeDefined();
    await expect(new Promise<void>((resolve, reject) => {
      const request = indexedDB.deleteDatabase("ipl-franchise-manager");
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error ?? new Error("Database connection was not released"));
      request.onblocked = () => reject(new Error("Database connection leaked after synchronous request failure"));
    })).resolves.toBeUndefined();
  });

  it("rejects asynchronous IndexedDB request failures and closes the connection", async () => {
    const originalGet = IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get = function () {
      const request = {
        result: undefined,
        error: new DOMException("Synthetic read failure", "UnknownError"),
        onsuccess: null,
        onerror: null,
      } as unknown as IDBRequest;
      queueMicrotask(() => request.onerror?.call(request, new Event("error")));
      return request;
    };
    try {
      await expect(store.load("career-a")).rejects.toThrow(/Synthetic read failure/);
    } finally {
      IDBObjectStore.prototype.get = originalGet;
    }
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
