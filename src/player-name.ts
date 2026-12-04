import { DEFAULT_PLAYER_NAME, MAX_PLAYER_NAME_LENGTH } from "./config";
import { readItem, writeItem } from "./storage";
import type { StorageLike } from "./storage";

const PLAYER_NAME_KEY = "snake.player-name";

/**
 * Entfernt Leerzeichen am Rand, kürzt lange Namen und ersetzt leere Eingaben
 * durch den Standardnamen.
 */
export function normalizePlayerName(name: string): string {
  const trimmed = name.trim().slice(0, MAX_PLAYER_NAME_LENGTH);
  return trimmed.length > 0 ? trimmed : DEFAULT_PLAYER_NAME;
}

export function loadPlayerName(storage: StorageLike): string {
  const raw = readItem(storage, PLAYER_NAME_KEY);
  if (raw === null) {
    return DEFAULT_PLAYER_NAME;
  }

  return normalizePlayerName(raw);
}

export function savePlayerName(storage: StorageLike, name: string): void {
  writeItem(storage, PLAYER_NAME_KEY, normalizePlayerName(name));
}
