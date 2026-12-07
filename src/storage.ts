/**
 * Minimal slice of `localStorage` that the app needs. In the browser this is
 * `window.localStorage`; in tests it is a small fake object.
 */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function readItem(storage: StorageLike, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

export function writeItem(
  storage: StorageLike,
  key: string,
  value: string,
): void {
  try {
    storage.setItem(key, value);
  } catch {
    // The value then only applies to this session.
  }
}
