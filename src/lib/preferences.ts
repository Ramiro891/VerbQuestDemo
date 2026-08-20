import { storage, STORAGE_KEYS } from "./storage"

export type Preferences = {
  audioEnabled: boolean
}

const DEFAULT_PREFERENCES: Preferences = {
  audioEnabled: true,
}

export function getPreferences(): Preferences {
  return storage.get<Preferences>(STORAGE_KEYS.PREFERENCES) ?? DEFAULT_PREFERENCES
}

export function setPreferences(patch: Partial<Preferences>): Preferences {
  const updated = { ...getPreferences(), ...patch }
  storage.set(STORAGE_KEYS.PREFERENCES, updated)
  return updated
}
