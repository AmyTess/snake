import { describe, expect, it } from "vitest";
import {
  INITIAL_TICK_MS,
  MIN_TICK_MS,
  TICK_STEP_MS,
} from "../src/config";
import { tickIntervalMs } from "../src/game/timing";

describe("tickIntervalMs", () => {
  it("startet bei Score 0 mit dem Ausgangsintervall", () => {
    expect(tickIntervalMs(0)).toBe(150);
    expect(tickIntervalMs(0)).toBe(INITIAL_TICK_MS);
  });

  it("senkt das Intervall um einen festen Schritt pro Punkt", () => {
    expect(tickIntervalMs(5)).toBe(140);
    expect(tickIntervalMs(5)).toBe(INITIAL_TICK_MS - 5 * TICK_STEP_MS);
  });

  it("wird nur langsam schneller", () => {
    expect(tickIntervalMs(10)).toBe(130);
    expect(tickIntervalMs(34)).toBe(82);
    expect(tickIntervalMs(35)).toBe(MIN_TICK_MS);
  });

  it("bleibt bei hohem Score an der Untergrenze", () => {
    expect(tickIntervalMs(50)).toBe(80);
    expect(tickIntervalMs(50)).toBe(MIN_TICK_MS);
  });

  it("fällt bei steigendem Score nie unter die Untergrenze", () => {
    for (let score = 0; score < 100; score += 1) {
      expect(tickIntervalMs(score)).toBeGreaterThanOrEqual(MIN_TICK_MS);
    }
  });
});
