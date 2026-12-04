import type { Tempo } from "./config";
import { readItem, writeItem } from "./storage";
import type { StorageLike } from "./storage";

const TEMPO_KEY = "snake.tempo";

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
