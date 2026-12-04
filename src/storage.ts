/**
 * Minimaler Ausschnitt aus `localStorage`, den die App braucht. Im Browser ist
 * das `window.localStorage`, in Tests ein einfaches Fake-Objekt.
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
    // Der Wert gilt dann nur für diese Sitzung.
  }
}
