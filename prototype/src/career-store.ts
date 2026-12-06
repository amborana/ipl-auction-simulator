export const CAREER_SCHEMA_VERSION = 1;

export interface CareerSave<TState> {
  readonly id: string;
  readonly schemaVersion: number;
  readonly engineVersion: string;
  readonly updatedAt: string;
  readonly state: TState;
}

export interface CareerStore<TState> {
  save(career: CareerSave<TState>): Promise<void>;
  load(id: string): Promise<CareerSave<TState> | null>;
  list(): Promise<readonly Pick<CareerSave<TState>, "id" | "updatedAt">[]>;
  delete(id: string): Promise<void>;
}

const DATABASE_NAME = "ipl-franchise-manager";
const STORE_NAME = "careers";

export class IndexedDbCareerStore<TState> implements CareerStore<TState> {
  async save(career: CareerSave<TState>): Promise<void> {
    const db = await this.open();
    await this.transaction(db, "readwrite", (store) => store.put(career));
  }

  async load(id: string): Promise<CareerSave<TState> | null> {
    const db = await this.open();
    return this.transaction<CareerSave<TState> | undefined>(db, "readonly", (store) => store.get(id))
      .then((value) => value ?? null);
  }

  async list(): Promise<readonly Pick<CareerSave<TState>, "id" | "updatedAt">[]> {
    const db = await this.open();
    const records = await this.transaction<CareerSave<TState>[]>(db, "readonly", (store) => store.getAll());
    return records
      .filter((record): record is CareerSave<TState> =>
        typeof record?.id === "string" && typeof record.updatedAt === "string")
      .map(({ id, updatedAt }) => ({ id, updatedAt }))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async delete(id: string): Promise<void> {
    const db = await this.open();
    await this.transaction(db, "readwrite", (store) => store.delete(id));
  }

  private open(): Promise<IDBDatabase> {
    if (typeof indexedDB === "undefined") return Promise.reject(new Error("IndexedDB is unavailable in this environment"));
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE_NAME, CAREER_SCHEMA_VERSION);
      let settled = false;
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: "id" });
      };
      request.onsuccess = () => {
        if (settled) {
          request.result.close();
          return;
        }
        request.result.onversionchange = () => request.result.close();
        settled = true;
        resolve(request.result);
      };
      request.onerror = () => {
        if (settled) return;
        settled = true;
        reject(request.error ?? new Error("Could not open career database"));
      };
      request.onblocked = () => {
        if (settled) return;
        settled = true;
        reject(new Error("Career database upgrade is blocked by another open connection"));
      };
    });
  }

  private transaction<TResult>(
    db: IDBDatabase,
    mode: IDBTransactionMode,
    operation: (store: IDBObjectStore) => IDBRequest<TResult>,
  ): Promise<TResult> {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, mode);
      const request = operation(transaction.objectStore(STORE_NAME));
      let result: TResult | undefined;
      let settled = false;
      const fail = (error: DOMException | Error) => {
        if (settled) return;
        settled = true;
        db.close();
        reject(error);
      };

      request.onsuccess = () => {
        result = request.result;
      };
      request.onerror = () => {
        fail(request.error ?? new Error("Career storage operation failed"));
      };
      transaction.oncomplete = () => {
        db.close();
        if (settled) return;
        settled = true;
        resolve(result as TResult);
      };
      transaction.onabort = () => fail(transaction.error ?? new Error("Career storage transaction aborted"));
      transaction.onerror = () => fail(transaction.error ?? new Error("Career storage transaction failed"));
    });
  }
}
