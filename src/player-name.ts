import { DEFAULT_LANGUAGE, MAX_PLAYER_NAME_LENGTH } from "./config";
import type { Language } from "./config";
import { readItem, writeItem } from "./storage";
import type { StorageLike } from "./storage";

const PLAYER_NAME_KEY = "snake.player-name";

/** Name used when the player leaves the input empty. */
export function defaultPlayerName(language: Language): string {
  return language === "de" ? "Spieler" : "Player";
}

/**
 * Trim whitespace, limit the length, and fall back to the language's default
 * name when the input is empty.
 */
export function normalizePlayerName(
  name: string,
  language: Language = DEFAULT_LANGUAGE,
): string {
  const trimmed = name.trim().slice(0, MAX_PLAYER_NAME_LENGTH);
  return trimmed.length > 0 ? trimmed : defaultPlayerName(language);
}

export function loadPlayerName(
  storage: StorageLike,
  language: Language = DEFAULT_LANGUAGE,
): string {
  const raw = readItem(storage, PLAYER_NAME_KEY);
  if (raw === null) {
    return defaultPlayerName(language);
  }

  return normalizePlayerName(raw, language);
}

export function savePlayerName(
  storage: StorageLike,
  name: string,
  language: Language = DEFAULT_LANGUAGE,
): void {
  writeItem(storage, PLAYER_NAME_KEY, normalizePlayerName(name, language));
}
