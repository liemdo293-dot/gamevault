// Minimal promise-based IndexedDB wrapper. Two object stores:
//  - kv:     GAMEVAULT profile/statistics state (versioned)
//  - worlds: Pixel Worlds save slots
const DB_NAME = 'gamevault'
const DB_VERSION = 1
export type StoreName = 'kv' | 'worlds'

let dbPromise: Promise<IDBDatabase> | null = null

function open(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not available'))
      return
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv')
      if (!db.objectStoreNames.contains('worlds')) db.createObjectStore('worlds')
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  dbPromise.catch(() => {
    dbPromise = null
  })
  return dbPromise
}

function run<T>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest | void): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(store, mode)
        const req = fn(tx.objectStore(store))
        let result: T
        if (req) req.onsuccess = () => (result = req.result as T)
        // Resolve only when the transaction is durably complete.
        tx.oncomplete = () => resolve(result)
        tx.onerror = () => reject(tx.error)
        tx.onabort = () => reject(tx.error ?? new Error('Transaction aborted'))
      }),
  )
}

export const idb = {
  get: <T>(store: StoreName, key: string) => run<T | undefined>(store, 'readonly', (s) => s.get(key)),
  set: (store: StoreName, key: string, value: unknown) => run<void>(store, 'readwrite', (s) => s.put(value, key)),
  del: (store: StoreName, key: string) => run<void>(store, 'readwrite', (s) => s.delete(key)),
  keys: (store: StoreName) => run<IDBValidKey[]>(store, 'readonly', (s) => s.getAllKeys()),
  all: <T>(store: StoreName) => run<T[]>(store, 'readonly', (s) => s.getAll()),
  /** Writes several keys atomically in one transaction. */
  setMany: (store: StoreName, entries: [string, unknown][]) =>
    run<void>(store, 'readwrite', (s) => {
      for (const [k, v] of entries) s.put(v, k)
    }),
  delMany: (store: StoreName, keys: string[]) =>
    run<void>(store, 'readwrite', (s) => {
      for (const k of keys) s.delete(k)
    }),
  clear: (store: StoreName) => run<void>(store, 'readwrite', (s) => s.clear()),
}
