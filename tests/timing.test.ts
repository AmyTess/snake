import { describe, expect, it } from "vitest";
import { TEMPO_PRESETS } from "../src/config";
import { tickIntervalMs } from "../src/game/timing";

describe("tickIntervalMs", () => {
  it("startet bei Score 0 mit dem Ausgangsintervall", () => {
    expect(tickIntervalMs(0)).toBe(150);
    expect(tickIntervalMs(0)).toBe(TEMPO_PRESETS.normal.initialMs);
  });

  it("senkt das Intervall um einen festen Schritt pro Punkt", () => {
    expect(tickIntervalMs(5)).toBe(140);
    expect(tickIntervalMs(5)).toBe(
      TEMPO_PRESETS.normal.initialMs - 5 * TEMPO_PRESETS.normal.stepMs,
    );
  });

  it("wird nur langsam schneller", () => {
    expect(tickIntervalMs(10)).toBe(130);
    expect(tickIntervalMs(34)).toBe(82);
    expect(tickIntervalMs(35)).toBe(TEMPO_PRESETS.normal.minMs);
  });

  it("bleibt bei hohem Score an der Untergrenze", () => {
    expect(tickIntervalMs(50)).toBe(80);
    expect(tickIntervalMs(50)).toBe(TEMPO_PRESETS.normal.minMs);
  });

  it("nutzt die gewählten Tempo-Presets", () => {
    expect(tickIntervalMs(0, "slow")).toBe(TEMPO_PRESETS.slow.initialMs);
    expect(tickIntervalMs(0, "fast")).toBe(TEMPO_PRESETS.fast.initialMs);
    expect(tickIntervalMs(100, "slow")).toBe(TEMPO_PRESETS.slow.minMs);
    expect(tickIntervalMs(100, "fast")).toBe(TEMPO_PRESETS.fast.minMs);
  });

  it("fällt bei steigendem Score nie unter die Untergrenze", () => {
    for (const tempo of ["slow", "normal", "fast"] as const) {
      for (let score = 0; score < 100; score += 1) {
        expect(tickIntervalMs(score, tempo)).toBeGreaterThanOrEqual(
          TEMPO_PRESETS[tempo].minMs,
        );
      }
    }
  });
});
