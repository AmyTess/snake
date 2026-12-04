import type { Tempo } from "./config";
import { readItem, writeItem } from "./storage";
import type { StorageLike } from "./storage";

const TEMPO_KEY = "snake.tempo";
const SOUND_KEY = "snake.sound";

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
 * Sound ist standardmäßig an. Nur ein ausdrückliches "off" schaltet ihn aus;
 * unbekannte oder kaputte Werte fallen auf den Standard zurück.
 */
export function loadSoundEnabled(storage: StorageLike): boolean {
  return readItem(storage, SOUND_KEY) !== "off";
}

export function saveSoundEnabled(storage: StorageLike, enabled: boolean): void {
  writeItem(storage, SOUND_KEY, enabled ? "on" : "off");
}
