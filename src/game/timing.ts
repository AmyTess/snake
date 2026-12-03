export const INITIAL_TICK_MS = 120;
export const TICK_STEP_MS = 6;
export const MIN_TICK_MS = 60;

/**
 * Liefert das Tick-Intervall für den aktuellen Score. Die Untergrenze ist
 * nötig, weil das Spiel sonst ab einem hohen Score unspielbar schnell wird.
 */
export function tickIntervalMs(score: number): number {
  return Math.max(MIN_TICK_MS, INITIAL_TICK_MS - score * TICK_STEP_MS);
}
