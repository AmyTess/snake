import { TEMPO_PRESETS } from "../config";
import type { GameMode, Tempo } from "../config";

/**
 * Returns the tick interval for the current score, tempo, and game mode.
 * In classic mode the interval gets shorter as the score grows, but never
 * below the tempo's minimum so the game stays playable.
 * In endless mode the interval stays constant for the selected tempo.
 */
export function tickIntervalMs(
  score: number,
  tempo: Tempo = "normal",
  mode: GameMode = "classic",
): number {
  const preset = TEMPO_PRESETS[tempo];
  if (mode === "endless") {
    return preset.initialMs;
  }

  return Math.max(preset.minMs, preset.initialMs - score * preset.stepMs);
}
