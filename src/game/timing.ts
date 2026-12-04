import { TEMPO_PRESETS } from "../config";
import type { Tempo } from "../config";

/**
 * Liefert das Tick-Intervall für den aktuellen Score und das gewählte Tempo.
 * Die Untergrenze ist nötig, weil das Spiel sonst ab einem hohen Score
 * unspielbar schnell wird.
 */
export function tickIntervalMs(score: number, tempo: Tempo = "normal"): number {
  const preset = TEMPO_PRESETS[tempo];
  return Math.max(preset.minMs, preset.initialMs - score * preset.stepMs);
}
