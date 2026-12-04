import { readItem, writeItem } from "./storage";
import type { StorageLike } from "./storage";

/** Speicher, den die Highscore-Funktionen brauchen. */
export type HighscoreStorage = StorageLike;

const HIGHSCORE_KEY = "snake.highscore";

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
