/**
 * Speicher, den die Highscore-Funktionen brauchen. Im Browser ist das
 * `window.localStorage`, in Tests ein einfaches Fake-Objekt.
 */
export interface HighscoreStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const HIGHSCORE_KEY = "snake.highscore";

function readItem(storage: HighscoreStorage, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function writeItem(
  storage: HighscoreStorage,
  key: string,
  value: string,
): void {
  try {
    storage.setItem(key, value);
  } catch {
    // Highscore gilt dann nur für diese Sitzung.
  }
}

export function loadHighscore(storage: HighscoreStorage): number {
  const raw = readItem(storage, HIGHSCORE_KEY);
  if (raw === null) {
    return 0;
  }

  // Der Wert kann fehlen, von Hand verändert oder aus einer alten Version
  // stammen. Nur nicht-negative Ganzzahlen ergeben einen sinnvollen Highscore.
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0) {
    return 0;
  }

  return value;
}

export function updateHighscore(
  storage: HighscoreStorage,
  score: number,
): number {
  const current = loadHighscore(storage);
  if (score <= current) {
    return current;
  }

  writeItem(storage, HIGHSCORE_KEY, String(score));
  return score;
}

export function resetHighscore(storage: HighscoreStorage): void {
  writeItem(storage, HIGHSCORE_KEY, "0");
}
