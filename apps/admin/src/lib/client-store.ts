import { useSyncExternalStore } from 'react'

const listeners = new Set<() => void>()

/** Call after writing to localStorage so subscribed components re-read it. */
export function notifyClientStoreChange(): void {
  listeners.forEach((listener) => { listener() })
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)

  if (typeof window !== 'undefined') {
    // Keeps other tabs in sync.
    window.addEventListener('storage', listener)
  }

  return () => {
    listeners.delete(listener)

    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', listener)
    }
  }
}

function noopSubscribe(): () => void {
  return () => {}
}

/**
 * False during server render and the first client render, true afterwards.
 * Lets a component wait for hydration without calling setState in an effect.
 */
export function useIsHydrated(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false)
}

/**
 * Reads a JSON value out of localStorage as an external store.
 *
 * The parsed object is cached against its raw string: useSyncExternalStore
 * compares snapshots by identity, so parsing on every call would loop forever.
 */
export function createJsonStore<T>(key: string): {
  useValue: () => T | null
  read: () => T | null
} {
  let cachedRaw: string | null = null
  let cachedValue: T | null = null

  const read = (): T | null => {
    if (typeof window === 'undefined') {
      return null
    }

    let raw: string | null = null

    try {
      raw = localStorage.getItem(key)
    } catch {
      raw = null
    }

    if (raw !== cachedRaw) {
      cachedRaw = raw

      try {
        cachedValue = raw ? JSON.parse(raw) as T : null
      } catch {
        cachedValue = null
      }
    }

    return cachedValue
  }

  return {
    read,
    useValue: () => useSyncExternalStore(subscribe, read, () => null),
  }
}

export { subscribe as subscribeToClientStore }
