const PREFIX = 'airportle:'

/** Reads JSON from localStorage. Returns `fallback` if missing, corrupted or storage is blocked. */
export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export function save<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Storage full or blocked (private mode) – the game still works, just without persistence.
  }
}

export function remove(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key)
  } catch {
    // ignore
  }
}

export const storageKeys = {
  game: (date: string) => `game:${date}`,
  board: (date: string) => `board:${date}`,
  stats: 'stats',
} as const
