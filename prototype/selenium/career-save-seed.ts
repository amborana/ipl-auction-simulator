const futureSave = {
  id: "future-schema-career",
  schemaVersion: 99,
  engineVersion: "99.0.0",
  updatedAt: new Date().toISOString(),
  state: { futurePayload: { marker: "must-remain-untouched" } },
};
const status = document.querySelector<HTMLElement>("#status");
function fail(message: string) {
  if (status) status.textContent = "SEED_FAILED: " + message;
}
try {
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase("ipl-franchise-manager");
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error("Could not reset browser save database"));
    request.onblocked = () => reject(new Error("Could not reset browser save database: blocked"));
  });
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("ipl-franchise-manager", 2);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains("careers")) request.result.createObjectStore("careers", { keyPath: "id" });
      if (!request.result.objectStoreNames.contains("auctions")) request.result.createObjectStore("auctions", { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open browser save database"));
  });
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction("careers", "readwrite");
    transaction.objectStore("careers").put(futureSave);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Could not seed future-version career"));
  });
  db.close();
  await new Promise(resolve => setTimeout(resolve, 50));
  location.replace("/");
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}
