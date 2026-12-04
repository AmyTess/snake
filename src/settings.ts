import type { Tempo } from "./config";
import { readItem, writeItem } from "./storage";
import type { StorageLike } from "./storage";

const TEMPO_KEY = "snake.tempo";
const SOUND_KEY = "snake.sound";
const MUSIC_KEY = "snake.music";

export function isTempo(value: string): value is Tempo {
  return value === "slow" || value === "normal" || value === "fast";
}

export function loadTempo(storage: StorageLike): Tempo {
  const raw = readItem(storage, TEMPO_KEY);
  if (raw === null || !isTempo(raw)) {
    return "normal";
  }

  return raw;
}

export function saveTempo(storage: StorageLike, tempo: Tempo): void {
  writeItem(storage, TEMPO_KEY, tempo);
}

/**
 * Schalter sind standardmäßig an. Nur ein ausdrückliches "off" schaltet sie
 * aus; unbekannte oder kaputte Werte fallen auf den Standard zurück.
 */
function loadEnabled(storage: StorageLike, key: string): boolean {
  return readItem(storage, key) !== "off";
}

function saveEnabled(
  storage: StorageLike,
  key: string,
  enabled: boolean,
): void {
  writeItem(storage, key, enabled ? "on" : "off");
}

export function loadSoundEnabled(storage: StorageLike): boolean {
  return loadEnabled(storage, SOUND_KEY);
}

export function saveSoundEnabled(storage: StorageLike, enabled: boolean): void {
  saveEnabled(storage, SOUND_KEY, enabled);
}

export function loadMusicEnabled(storage: StorageLike): boolean {
  return loadEnabled(storage, MUSIC_KEY);
}

export function saveMusicEnabled(storage: StorageLike, enabled: boolean): void {
  saveEnabled(storage, MUSIC_KEY, enabled);
}
