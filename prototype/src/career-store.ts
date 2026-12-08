export const CAREER_SCHEMA_VERSION = 1;
export const AUCTION_SNAPSHOT_SCHEMA_VERSION = 1;

export interface VersionedSave<TState> {
  readonly id: string;
  readonly schemaVersion: number;
  readonly engineVersion: string;
  readonly updatedAt: string;
  readonly state: TState;
}

export type CareerSave<TState> = VersionedSave<TState>;
export type AuctionSnapshot<TState> = VersionedSave<TState>;

export interface CareerStore<TState> {
  save(career: CareerSave<TState>): Promise<void>;
  load(id: string): Promise<CareerSave<TState> | null>;
  list(): Promise<readonly Pick<CareerSave<TState>, "id" | "updatedAt">[]>;
  delete(id: string): Promise<void>;
}

export interface AuctionStore<TState> {
  save(snapshot: AuctionSnapshot<TState>): Promise<void>;
  load(id: string): Promise<AuctionSnapshot<TState> | null>;
  list(): Promise<readonly Pick<AuctionSnapshot<TState>, "id" | "updatedAt">[]>;
  delete(id: string): Promise<void>;
}

const DATABASE_NAME = "ipl-franchise-manager";
const DATABASE_VERSION = 2;
const CAREER_STORE_NAME = "careers";
const AUCTION_STORE_NAME = "auctions";

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("IndexedDB is unavailable in this environment"));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    let settled = false;
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(CAREER_STORE_NAME)) db.createObjectStore(CAREER_STORE_NAME, { keyPath: "id" });
      if (!db.objectStoreNames.contains(AUCTION_STORE_NAME)) db.createObjectStore(AUCTION_STORE_NAME, { keyPath: "id" });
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
      reject(request.error ?? new Error("Could not open local save database"));
    };
    request.onblocked = () => {
      if (settled) return;
      settled = true;
      reject(new Error("Local save database upgrade is blocked by another open connection"));
    };
  });
}

function runTransaction<TResult>(
  db: IDBDatabase,
  storeName: string,
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<TResult>,
): Promise<TResult> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, mode);
    let request: IDBRequest<TResult>;
    try {
      request = operation(transaction.objectStore(storeName));
    } catch (error) {
      db.close();
      reject(error);
      return;
    }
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
      fail(request.error ?? new Error("Local save operation failed"));
    };
    transaction.oncomplete = () => {
      db.close();
      if (settled) return;
      settled = true;
      resolve(result as TResult);
    };
    transaction.onabort = () => fail(transaction.error ?? new Error("Local save transaction aborted"));
    transaction.onerror = () => fail(transaction.error ?? new Error("Local save transaction failed"));
  });
}

class IndexedDbRecordStore<TState, TRecord extends VersionedSave<TState>> {
  constructor(private readonly storeName: string) {}

  async save(record: TRecord): Promise<void> {
    const db = await openDatabase();
    await runTransaction(db, this.storeName, "readwrite", (store) => store.put(record));
  }

  async load(id: string): Promise<TRecord | null> {
    const db = await openDatabase();
    return runTransaction<TRecord | undefined>(db, this.storeName, "readonly", (store) => store.get(id))
      .then((value) => value ?? null);
  }

  async list(): Promise<readonly Pick<TRecord, "id" | "updatedAt">[]> {
    const db = await openDatabase();
    const records = await runTransaction<TRecord[]>(db, this.storeName, "readonly", (store) => store.getAll());
    return records
      .filter((record): record is TRecord =>
        typeof record?.id === "string" && typeof record.updatedAt === "string")
      .map(({ id, updatedAt }) => ({ id, updatedAt }))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async delete(id: string): Promise<void> {
    const db = await openDatabase();
    await runTransaction(db, this.storeName, "readwrite", (store) => store.delete(id));
  }
}

export class IndexedDbCareerStore<TState>
  extends IndexedDbRecordStore<TState, CareerSave<TState>>
  implements CareerStore<TState> {
  constructor() {
    super(CAREER_STORE_NAME);
  }
}

export class IndexedDbAuctionStore<TState>
  extends IndexedDbRecordStore<TState, AuctionSnapshot<TState>>
  implements AuctionStore<TState> {
  constructor() {
    super(AUCTION_STORE_NAME);
  }
}
