import { IndexedDbCareerStore } from "../src/career-store";
type State = { purseLakhs: number; signedPlayerIds: string[] };
const store = new IndexedDbCareerStore<State>();
const result = document.querySelector<HTMLOutputElement>("#result");
function finish(status: string, message: string) {
  if (!result) throw new Error("Missing browser test output element");
  result.dataset.status = status;
  result.textContent = message;
}
function openDatabase(version?: number): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = version === undefined ? indexedDB.open("ipl-franchise-manager") : indexedDB.open("ipl-franchise-manager", version);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open browser database"));
    request.onblocked = () => reject(new Error("Browser database operation was blocked"));
  });
}
async function seedVersionOneDatabase() {
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase("ipl-franchise-manager");
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error("Could not reset browser database"));
    request.onblocked = () => reject(new Error("Browser database reset was blocked"));
  });
  const legacy = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("ipl-franchise-manager", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("careers", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not create version-1 database"));
  });
  await new Promise<void>((resolve, reject) => {
    const transaction = legacy.transaction("careers", "readwrite");
    transaction.objectStore("careers").put({
      id: "selenium-legacy-career", schemaVersion: 1, engineVersion: "0.1.0",
      updatedAt: "2025-01-01T00:00:00.000Z",
      state: { purseLakhs: 12_000, signedPlayerIds: ["legacy-player"] },
    });
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Could not seed version-1 career"));
  });
  legacy.close();
  const migrated = await store.load("selenium-legacy-career");
  if (!migrated || migrated.state.purseLakhs !== 12_000 || migrated.state.signedPlayerIds[0] !== "legacy-player") {
    throw new Error("Version-1 career was not preserved through database upgrade");
  }
  const upgraded = await openDatabase();
  const valid = upgraded.version === 2 && upgraded.objectStoreNames.contains("careers") && upgraded.objectStoreNames.contains("auctions");
  upgraded.close();
  if (!valid) throw new Error("Database did not upgrade to version 2 with both stores");
}
try {
  const mode = new URLSearchParams(location.search).get("mode");
  if (mode === "upgrade") {
    await seedVersionOneDatabase();
    finish("upgraded", "CAREER_DB_UPGRADE_OK");
  } else if (mode === "write") {
    await store.save({
      id: "selenium-career", schemaVersion: 1, engineVersion: "0.1.0",
      updatedAt: "2026-12-08T10:00:00.000Z",
      state: { purseLakhs: 12_000, signedPlayerIds: ["player-1", "player-2"] },
    });
    finish("saved", "CAREER_SAVE_WRITTEN");
  } else {
    const loaded = await store.load("selenium-career");
    const list = await store.list();
    if (!loaded || loaded.state.purseLakhs !== 12_000 || loaded.state.signedPlayerIds.join(",") !== "player-1,player-2" ||
        !list.some(item => item.id === "selenium-career")) throw new Error("Career save did not survive page navigation");
    await store.delete("selenium-career");
    if (await store.load("selenium-career")) throw new Error("Career delete did not persist");
    finish("verified", "CAREER_STORE_SELENIUM_OK");
  }
} catch (error) {
  finish("failed", error instanceof Error ? error.message : String(error));
}
