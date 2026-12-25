/**
 * Tiny JSON helpers over localStorage, shared by the repositories. Every read
 * is validated by the caller; failures fall back quietly so the app keeps
 * working when storage is blocked or full.
 */
export function readJSON(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}

export function writeJSON(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function removeKey(key: string): void {
  try {
    window.localStorage.removeItem(key)
  } catch {
    /* ignore */
  }
}

/**
 * A minimal external store for useSyncExternalStore: notifies subscribers on
 * local changes and when another tab writes the same key.
 */
export function createStore<T>(key: string, read: () => T) {
  let snapshot = read()
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach((l) => l())

  function onStorage(event: StorageEvent) {
    if (event.key !== key && event.key !== null) return
    snapshot = read()
    notify()
  }

  return {
    get: () => snapshot,
    /** Re-read after a write in this tab. */
    refresh() {
      snapshot = read()
      notify()
    },
    subscribe(listener: () => void) {
      if (listeners.size === 0) window.addEventListener('storage', onStorage)
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0) window.removeEventListener('storage', onStorage)
      }
    },
  }
}
