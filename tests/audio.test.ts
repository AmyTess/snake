import { afterEach, describe, expect, it, vi } from "vitest";
import { createFakeAudio } from "./fake-audio";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("getAudioContext", () => {
  it("erzeugt den AudioContext nur einmal", async () => {
    const audio = createFakeAudio();
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const { getAudioContext } = await import("../src/audio");

    const first = getAudioContext();
    const second = getAudioContext();

    expect(first).toBe(second);
    expect(audio.contextCount()).toBe(1);
  });

  it("liefert null, wenn Web Audio fehlt", async () => {
    vi.stubGlobal("AudioContext", undefined);
    const { getAudioContext, unlockAudio } = await import("../src/audio");

    expect(getAudioContext()).toBeNull();
    expect(() => unlockAudio()).not.toThrow();
  });
});
