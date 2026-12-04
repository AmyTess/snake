import { INITIAL_TICK_MS, MIN_TICK_MS, TICK_STEP_MS } from "../config";

/**
 * Liefert das Tick-Intervall für den aktuellen Score. Die Untergrenze ist
 * nötig, weil das Spiel sonst ab einem hohen Score unspielbar schnell wird.
 */
export function tickIntervalMs(score: number): number {
  return Math.max(MIN_TICK_MS, INITIAL_TICK_MS - score * TICK_STEP_MS);
}
