import { MAX_SCORES } from "./config";
import { readItem, writeItem } from "./storage";
import type { StorageLike } from "./storage";

/** Speicher, den die Highscore-Funktionen brauchen. */
export type HighscoreStorage = StorageLike;

const SCORES_KEY = "snake.scores";
const LEGACY_HIGHSCORE_KEY = "snake.highscore";

/** Liest den einzelnen Highscore aus früheren Versionen. */
function parseLegacyHighscore(storage: HighscoreStorage): number {
  const raw = readItem(storage, LEGACY_HIGHSCORE_KEY);
  if (raw === null) {
    return 0;
  }

  // Der Wert kann von Hand verändert oder aus einer alten Version stammen.
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0) {
    return 0;
  }

  return value;
}

/**
 * Wandelt den gespeicherten JSON-Text in eine sortierte Liste um. `null`
 * bedeutet: kein brauchbarer Wert vorhanden, dann greift der alte Highscore.
 */
function parseScores(raw: string | null): number[] | null {
  if (raw === null) {
    return null;
  }

  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) {
      return null;
    }

    const entries: unknown[] = value;
    const numbers = entries.filter(
      (entry): entry is number =>
        typeof entry === "number" && Number.isInteger(entry) && entry > 0,
    );

    return numbers.sort((a, b) => b - a).slice(0, MAX_SCORES);
  } catch {
    return null;
  }
}

/**
 * Lädt die besten Ergebnisse, das höchste zuerst. Ältere Versionen speicherten
 * nur einen einzelnen Highscore; der wird als erster Eintrag übernommen.
 */
export function loadScores(storage: HighscoreStorage): number[] {
  const stored = parseScores(readItem(storage, SCORES_KEY));
  if (stored !== null) {
    return stored;
  }

  const legacy = parseLegacyHighscore(storage);
  return legacy > 0 ? [legacy] : [];
}

export function loadHighscore(storage: HighscoreStorage): number {
  return loadScores(storage)[0] ?? 0;
}

/**
 * Fügt einen Score hinzu und liefert die neue Bestenliste zurück. Null oder
 * negative Werte werden nicht gespeichert.
 */
export function recordScore(
  storage: HighscoreStorage,
  score: number,
): number[] {
  const scores = loadScores(storage);
  if (!Number.isInteger(score) || score <= 0) {
    return scores;
  }

  const best = [...scores, score].sort((a, b) => b - a).slice(0, MAX_SCORES);
  writeItem(storage, SCORES_KEY, JSON.stringify(best));
  // Den alten Einzel-Highscore weiter pflegen, falls eine ältere Version läuft.
  writeItem(storage, LEGACY_HIGHSCORE_KEY, String(best[0] ?? 0));
  return best;
}

export function resetHighscore(storage: HighscoreStorage): void {
  writeItem(storage, SCORES_KEY, "[]");
  writeItem(storage, LEGACY_HIGHSCORE_KEY, "0");
}
