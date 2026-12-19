/**
 * Offline-first storage abstraction layer backed by localStorage with
 * safe serialization, schema versioning, and graceful memory fallback.
 */

const memoryFallback = new Map<string, string>();

const KEY_PREFIX = 'mellowlift:v1:';

function isLocalStorageAvailable(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const probe = '__mellowlift_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

const canUseLocalStorage = isLocalStorageAvailable();

export const storage = {
  get<T>(key: string, fallback: T): T {
    const fullKey = `${KEY_PREFIX}${key}`;
    try {
      const raw = canUseLocalStorage
        ? window.localStorage.getItem(fullKey)
        : memoryFallback.get(fullKey) ?? null;
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },

  set<T>(key: string, value: T): void {
    const fullKey = `${KEY_PREFIX}${key}`;
    try {
      const serialized = JSON.stringify(value);
      if (canUseLocalStorage) {
        window.localStorage.setItem(fullKey, serialized);
      } else {
        memoryFallback.set(fullKey, serialized);
      }
    } catch {
      // Ignore quota errors silently to avoid interrupting active workouts
    }
  },

  remove(key: string): void {
    const fullKey = `${KEY_PREFIX}${key}`;
    try {
      if (canUseLocalStorage) {
        window.localStorage.removeItem(fullKey);
      } else {
        memoryFallback.delete(fullKey);
      }
    } catch {
      // noop
    }
  },

  keys(): string[] {
    try {
      if (canUseLocalStorage) {
        const result: string[] = [];
        for (let i = 0; i < window.localStorage.length; i += 1) {
          const k = window.localStorage.key(i);
          if (k && k.startsWith(KEY_PREFIX)) {
            result.push(k.slice(KEY_PREFIX.length));
          }
        }
        return result;
      }
      return Array.from(memoryFallback.keys())
        .filter((k) => k.startsWith(KEY_PREFIX))
        .map((k) => k.slice(KEY_PREFIX.length));
    } catch {
      return [];
    }
  },
};

export const STORAGE_KEYS = {
  GYM_STATE: 'gym_state',
  HABITS_STATE: 'habits_state',
  BOOKS_STATE: 'books_state',
  CALENDAR_STATE: 'calendar_state',
  ACTIVITY_METRICS: 'activity_metrics',
  LAST_BACKUP_AT: 'last_backup_at',
} as const;
