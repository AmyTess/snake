import { describe, expect, it } from "vitest";
import { TEMPO_PRESETS } from "../src/config";
import { tickIntervalMs } from "../src/game/timing";

describe("tickIntervalMs", () => {
  it("starts at the initial interval for score 0", () => {
    expect(tickIntervalMs(0)).toBe(150);
    expect(tickIntervalMs(0)).toBe(TEMPO_PRESETS.normal.initialMs);
  });

  it("reduces the interval by a fixed step per point", () => {
    expect(tickIntervalMs(5)).toBe(140);
    expect(tickIntervalMs(5)).toBe(
      TEMPO_PRESETS.normal.initialMs - 5 * TEMPO_PRESETS.normal.stepMs,
    );
  });

  it("gets faster only gradually", () => {
    expect(tickIntervalMs(10)).toBe(130);
    expect(tickIntervalMs(34)).toBe(82);
    expect(tickIntervalMs(35)).toBe(TEMPO_PRESETS.normal.minMs);
  });

  it("stays at the minimum interval for high scores", () => {
    expect(tickIntervalMs(50)).toBe(80);
    expect(tickIntervalMs(50)).toBe(TEMPO_PRESETS.normal.minMs);
  });

  it("uses the selected tempo presets", () => {
    expect(tickIntervalMs(0, "slow")).toBe(TEMPO_PRESETS.slow.initialMs);
    expect(tickIntervalMs(0, "fast")).toBe(TEMPO_PRESETS.fast.initialMs);
    expect(tickIntervalMs(100, "slow")).toBe(TEMPO_PRESETS.slow.minMs);
    expect(tickIntervalMs(100, "fast")).toBe(TEMPO_PRESETS.fast.minMs);
  });

  it("never falls below the minimum as score increases", () => {
    for (const tempo of ["slow", "normal", "fast"] as const) {
      for (let score = 0; score < 100; score += 1) {
        expect(tickIntervalMs(score, tempo)).toBeGreaterThanOrEqual(
          TEMPO_PRESETS[tempo].minMs,
        );
      }
    }
  });

  it("keeps classic mode speed-up behavior explicitly", () => {
    expect(tickIntervalMs(0, "normal", "classic")).toBe(
      TEMPO_PRESETS.normal.initialMs,
    );
    expect(tickIntervalMs(10, "normal", "classic")).toBe(130);
    expect(tickIntervalMs(100, "fast", "classic")).toBe(TEMPO_PRESETS.fast.minMs);
  });

  it("uses classic speed-up behavior in time attack mode", () => {
    for (const score of [0, 10, 35, 100]) {
      expect(tickIntervalMs(score, "normal", "time_attack")).toBe(
        tickIntervalMs(score, "normal", "classic"),
      );
    }
  });

  it("keeps a constant interval in endless mode", () => {
    for (const score of [0, 5, 35, 100]) {
      expect(tickIntervalMs(score, "slow", "endless")).toBe(
        TEMPO_PRESETS.slow.initialMs,
      );
      expect(tickIntervalMs(score, "normal", "endless")).toBe(
        TEMPO_PRESETS.normal.initialMs,
      );
      expect(tickIntervalMs(score, "fast", "endless")).toBe(
        TEMPO_PRESETS.fast.initialMs,
      );
    }
  });
});
