import { DEFAULT_LANGUAGE, DEFAULT_PLAYER_NAME, MAX_SCORES } from "./config";
import type { Language } from "./config";
import { normalizePlayerName } from "./player-name";
import { readItem, writeItem } from "./storage";
import type { StorageLike } from "./storage";

/** Storage required by the high score functions. */
export type HighscoreStorage = StorageLike;

/** One entry in the scoreboard. */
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
 * Convert a stored entry into a score. Older versions stored only the number;
 * those numbers get the default name.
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
 * Convert stored JSON into a sorted list. `null` means no usable value was
 * found, so the legacy high score is used instead.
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

/** Read the single high score from older versions. */
function parseLegacyHighscore(storage: HighscoreStorage): number {
  const raw = readItem(storage, LEGACY_HIGHSCORE_KEY);
  if (raw === null) {
    return 0;
  }

  // The value may have been changed manually or come from an old version.
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0) {
    return 0;
  }

  return value;
}

/**
 * Load the best results, highest first. Older versions stored only one high
 * score; that value is adopted as the first entry.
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
 * Check whether a score would still make the top 5. Only then is asking for a
 * name worthwhile; a score tied with the last place would be pushed out.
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
 * Add a named score and return the new scoreboard. Zero or negative values are
 * not stored.
 */
export function recordScore(
  storage: HighscoreStorage,
  name: string,
  score: number,
  language: Language = DEFAULT_LANGUAGE,
): ScoreEntry[] {
  const scores = loadScores(storage);
  if (!isValidScore(score)) {
    return scores;
  }

  const entry: ScoreEntry = { name: normalizePlayerName(name, language), score };
  const best = sortEntries([...scores, entry]);
  writeItem(storage, SCORES_KEY, JSON.stringify(best));
  // Keep the old single high score for compatibility with older versions.
  writeItem(storage, LEGACY_HIGHSCORE_KEY, String(best[0]?.score ?? 0));
  return best;
}

export function resetHighscore(storage: HighscoreStorage): void {
  writeItem(storage, SCORES_KEY, "[]");
  writeItem(storage, LEGACY_HIGHSCORE_KEY, "0");
}
