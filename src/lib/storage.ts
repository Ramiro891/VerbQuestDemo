const STORAGE_PREFIX = "verbquest:"

export interface StorageAdapter {
  get<T>(key: string): T | null
  set<T>(key: string, value: T): void
  remove(key: string): void
}

class LocalStorageAdapter implements StorageAdapter {
  get<T>(key: string): T | null {
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + key)
      return raw ? (JSON.parse(raw) as T) : null
    } catch {
      return null
    }
  }

  set<T>(key: string, value: T): void {
    try {
      localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value))
    } catch {
      // storage unavailable or full: fail silently, app keeps working in-memory
    }
  }

  remove(key: string): void {
    localStorage.removeItem(STORAGE_PREFIX + key)
  }
}

export const storage: StorageAdapter = new LocalStorageAdapter()

export const STORAGE_KEYS = {
  PROGRESS: "progress",
  MASTERY: "mastery",
  SESSIONS: "sessions",
  PREFERENCES: "preferences",
  TENSE_STATS: "tenseStats",
} as const
