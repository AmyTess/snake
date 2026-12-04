import { afterEach, describe, expect, it, vi } from "vitest";
import { createFakeAudio } from "./fake-audio";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("playEatSound", () => {
  it("spielt zwei kurze, aufsteigende Töne", async () => {
    const audio = createFakeAudio();
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const sound = await import("../src/sound");

    sound.playEatSound();

    expect(audio.tones.map((tone) => tone.frequency)).toEqual([660, 880]);
    expect(audio.tones.map((tone) => tone.type)).toEqual([
      "triangle",
      "triangle",
    ]);
    expect(audio.tones.map((tone) => tone.startAt)).toEqual([10, 10.045]);
    expect(audio.tones.map((tone) => tone.stopAt)[0]).toBeCloseTo(10.11);
    expect(audio.tones.map((tone) => tone.stopAt)[1]).toBeCloseTo(10.185);
  });

  it("blendet die Töne weich ein und aus", async () => {
    const audio = createFakeAudio();
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const sound = await import("../src/sound");

    sound.playEatSound();

    const calls = audio.gains.flatMap((gain) =>
      gain.calls.map((call) => `${call.kind}:${call.value}`),
    );
    expect(calls).toEqual([
      "set:0.0001",
      "linear:0.05",
      "exponential:0.0001",
      "set:0.0001",
      "linear:0.05",
      "exponential:0.0001",
    ]);
  });
});

describe("playRecordSound", () => {
  it("spielt ein aufsteigendes C-Dur-Arpeggio", async () => {
    const audio = createFakeAudio();
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const sound = await import("../src/sound");

    sound.playRecordSound();

    expect(audio.tones.map((tone) => tone.frequency)).toEqual([
      523.25, 659.25, 783.99,
    ]);
    expect(audio.tones.map((tone) => tone.startAt)).toEqual([10, 10.1, 10.2]);
  });

  it("nutzt für alle Töne denselben AudioContext", async () => {
    const audio = createFakeAudio();
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const sound = await import("../src/sound");

    sound.playEatSound();
    sound.playRecordSound();

    expect(audio.contextCount()).toBe(1);
  });
});

describe("Sound ohne Web Audio", () => {
  it("bleibt stumm, ohne zu werfen", async () => {
    vi.stubGlobal("AudioContext", undefined);
    const sound = await import("../src/sound");

    expect(() => sound.playEatSound()).not.toThrow();
    expect(() => sound.playRecordSound()).not.toThrow();
  });
});
