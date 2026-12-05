import { afterEach, describe, expect, it, vi } from "vitest";
import { createFakeAudio } from "./fake-audio";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("playEatSound", () => {
  it("plays two short rising tones", async () => {
    const audio = createFakeAudio();
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const sound = await import("../src/sound");

    sound.playEatSound(1);

    expect(audio.tones.map((tone) => tone.frequency)).toEqual([660, 880]);
    expect(audio.tones.map((tone) => tone.type)).toEqual(["triangle", "triangle"]);
    expect(audio.tones.map((tone) => tone.startAt)).toEqual([10, 10.045]);
    expect(audio.tones.map((tone) => tone.stopAt)[0]).toBeCloseTo(10.11);
    expect(audio.tones.map((tone) => tone.stopAt)[1]).toBeCloseTo(10.185);
  });

  it("fades tones in and out softly", async () => {
    const audio = createFakeAudio();
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const sound = await import("../src/sound");

    sound.playEatSound(1);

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

  it("scales gain with the volume", async () => {
    const audio = createFakeAudio();
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const sound = await import("../src/sound");

    sound.playEatSound(0.5);

    const peaks = audio.gains.flatMap((gain) =>
      gain.calls.filter((call) => call.kind === "linear").map((call) => call.value),
    );
    expect(peaks).toEqual([0.025, 0.025]);
  });

  it("plays nothing at volume 0", async () => {
    const audio = createFakeAudio();
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const sound = await import("../src/sound");

    sound.playEatSound(0);

    expect(audio.tones).toHaveLength(0);
    expect(audio.contextCount()).toBe(0);
  });
});

describe("playRecordSound", () => {
  it("plays a rising C-major arpeggio", async () => {
    const audio = createFakeAudio();
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const sound = await import("../src/sound");

    sound.playRecordSound(1);

    expect(audio.tones.map((tone) => tone.frequency)).toEqual([523.25, 659.25, 783.99]);
    expect(audio.tones.map((tone) => tone.startAt)).toEqual([10, 10.1, 10.2]);
  });

  it("reuses the same audio context for all tones", async () => {
    const audio = createFakeAudio();
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const sound = await import("../src/sound");

    sound.playEatSound(1);
    sound.playRecordSound(1);

    expect(audio.contextCount()).toBe(1);
  });
});

describe("Sound without Web Audio", () => {
  it("stays silent without throwing", async () => {
    vi.stubGlobal("AudioContext", undefined);
    const sound = await import("../src/sound");

    expect(() => sound.playEatSound(1)).not.toThrow();
    expect(() => sound.playRecordSound(1)).not.toThrow();
  });
});
