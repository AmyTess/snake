import { afterEach, describe, expect, it, vi } from "vitest";

interface FakeTone {
  type: string;
  frequency: number;
  startAt: number;
  stopAt: number;
}

/**
 * Minimaler AudioContext, der die geplanten Töne mitschreibt. So lassen sich
 * Frequenzen, Timing und Lautstärkeverlauf ohne echte Audioausgabe prüfen.
 */
function createFakeAudio() {
  const tones: FakeTone[] = [];
  const gainCalls: string[] = [];
  let contextCount = 0;

  class FakeAudioContext {
    state = "running";
    currentTime = 10;
    destination = {};

    constructor() {
      contextCount += 1;
    }

    createOscillator() {
      const tone: FakeTone = {
        type: "",
        frequency: 0,
        startAt: 0,
        stopAt: 0,
      };

      return {
        get type(): string {
          return tone.type;
        },
        set type(value: string) {
          tone.type = value;
        },
        frequency: {
          get value(): number {
            return tone.frequency;
          },
          set value(value: number) {
            tone.frequency = value;
          },
        },
        connect() {},
        start(at: number) {
          tone.startAt = at;
          tones.push(tone);
        },
        stop(at: number) {
          tone.stopAt = at;
        },
      };
    }

    createGain() {
      return {
        gain: {
          setValueAtTime(value: number) {
            gainCalls.push(`set:${value}`);
          },
          linearRampToValueAtTime(value: number) {
            gainCalls.push(`linear:${value}`);
          },
          exponentialRampToValueAtTime(value: number) {
            gainCalls.push(`exponential:${value}`);
          },
        },
        connect() {},
      };
    }

    resume() {
      this.state = "running";
      return Promise.resolve();
    }
  }

  return {
    FakeAudioContext,
    tones,
    gainCalls,
    contextCount: () => contextCount,
  };
}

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

    expect(audio.gainCalls).toEqual([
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

    expect(() => sound.unlockSound()).not.toThrow();
    expect(() => sound.playEatSound()).not.toThrow();
    expect(() => sound.playRecordSound()).not.toThrow();
  });
});
