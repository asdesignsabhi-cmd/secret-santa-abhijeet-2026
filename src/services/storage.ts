export interface KeyValueStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

/** The JSON store the experience persists to (localStorage, or memory when unavailable). */
export interface AsyncStore {
  get<T>(key: string): Promise<T | null>
  set(key: string, value: unknown): Promise<void>
  delete(key: string): Promise<void>
}

export const STORAGE_PREFIX = 'secret-santa'

export function createMemoryStorage(): KeyValueStorage {
  const values = new Map<string, string>()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
  }
}

/** localStorage when available (it can throw in private modes), otherwise in-memory. */
export function getBrowserStorage(): KeyValueStorage {
  try {
    const probe = `${STORAGE_PREFIX}:probe`
    window.localStorage.setItem(probe, '1')
    window.localStorage.removeItem(probe)
    return window.localStorage
  } catch {
    return createMemoryStorage()
  }
}

export function readJson<T>(storage: KeyValueStorage, key: string): T | null {
  const raw = storage.getItem(key)
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export function writeJson(storage: KeyValueStorage, key: string, value: unknown): void {
  storage.setItem(key, JSON.stringify(value))
}

export function createLocalStore(storage: KeyValueStorage = getBrowserStorage(), prefix = STORAGE_PREFIX): AsyncStore {
  return {
    get: async <T>(key: string) => readJson<T>(storage, `${prefix}:${key}`),
    set: async (key, value) => writeJson(storage, `${prefix}:${key}`, value),
    delete: async (key) => storage.removeItem(`${prefix}:${key}`),
  }
}

export function createMemoryStore(): AsyncStore {
  return createLocalStore(createMemoryStorage())
}
