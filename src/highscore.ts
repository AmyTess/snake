import { DEFAULT_PLAYER_NAME, MAX_SCORES } from "./config";
import { normalizePlayerName } from "./player-name";
import { readItem, writeItem } from "./storage";
import type { StorageLike } from "./storage";

/** Speicher, den die Highscore-Funktionen brauchen. */
export type HighscoreStorage = StorageLike;

/** Ein Eintrag der Bestenliste. */
export interface ScoreEntry {
  name: string;
  score: number;
}

const SCORES_KEY = "snake.scores";
const LEGACY_HIGHSCORE_KEY = "snake.highscore";

function isValidScore(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Wandelt einen gespeicherten Eintrag in einen Score um. Frühere Versionen
 * speicherten nur die Punktzahl; solche Zahlen bekommen den Standardnamen.
 */
function parseEntry(value: unknown): ScoreEntry | null {
  if (isValidScore(value)) {
    return { name: DEFAULT_PLAYER_NAME, score: value };
  }
  if (!isRecord(value) || !isValidScore(value.score)) {
    return null;
  }

  const name =
    typeof value.name === "string"
      ? normalizePlayerName(value.name)
      : DEFAULT_PLAYER_NAME;
  return { name, score: value.score };
}

function sortEntries(entries: ScoreEntry[]): ScoreEntry[] {
  return [...entries].sort((a, b) => b.score - a.score).slice(0, MAX_SCORES);
}

/**
 * Wandelt den gespeicherten JSON-Text in eine sortierte Liste um. `null`
 * bedeutet: kein brauchbarer Wert vorhanden, dann greift der alte Highscore.
 */
function parseScores(raw: string | null): ScoreEntry[] | null {
  if (raw === null) {
    return null;
  }

  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) {
      return null;
    }

    const entries: ScoreEntry[] = [];
    for (const item of value) {
      const entry = parseEntry(item);
      if (entry !== null) {
        entries.push(entry);
      }
    }

    return sortEntries(entries);
  } catch {
    return null;
  }
}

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
 * Lädt die besten Ergebnisse, das höchste zuerst. Ältere Versionen speicherten
 * nur einen einzelnen Highscore; der wird als erster Eintrag übernommen.
 */
export function loadScores(storage: HighscoreStorage): ScoreEntry[] {
  const stored = parseScores(readItem(storage, SCORES_KEY));
  if (stored !== null) {
    return stored;
  }

  const legacy = parseLegacyHighscore(storage);
  return legacy > 0 ? [{ name: DEFAULT_PLAYER_NAME, score: legacy }] : [];
}

export function loadHighscore(storage: HighscoreStorage): number {
  return loadScores(storage)[0]?.score ?? 0;
}

/**
 * Prüft, ob ein Score noch in die Top 5 käme. Nur dann lohnt die Namensfrage
 * nach dem Spiel; bei punktgleichem letzten Platz würde der neue Eintrag
 * herausfallen.
 */
export function qualifiesForScores(
  storage: HighscoreStorage,
  score: number,
): boolean {
  if (!isValidScore(score)) {
    return false;
  }

  const scores = loadScores(storage);
  if (scores.length < MAX_SCORES) {
    return true;
  }

  const lowest = scores[scores.length - 1]?.score ?? 0;
  return score > lowest;
}

/**
 * Fügt einen Score mit Namen hinzu und liefert die neue Bestenliste zurück.
 * Null oder negative Werte werden nicht gespeichert.
 */
export function recordScore(
  storage: HighscoreStorage,
  name: string,
  score: number,
): ScoreEntry[] {
  const scores = loadScores(storage);
  if (!isValidScore(score)) {
    return scores;
  }

  const entry: ScoreEntry = { name: normalizePlayerName(name), score };
  const best = sortEntries([...scores, entry]);
  writeItem(storage, SCORES_KEY, JSON.stringify(best));
  // Den alten Einzel-Highscore weiter pflegen, falls eine ältere Version läuft.
  writeItem(storage, LEGACY_HIGHSCORE_KEY, String(best[0]?.score ?? 0));
  return best;
}

export function resetHighscore(storage: HighscoreStorage): void {
  writeItem(storage, SCORES_KEY, "[]");
  writeItem(storage, LEGACY_HIGHSCORE_KEY, "0");
}
