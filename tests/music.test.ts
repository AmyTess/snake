import { afterEach, describe, expect, it, vi } from "vitest";
import { createFakeAudio } from "./fake-audio";

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("startMusic", () => {
  it("plant eine Schleife mit Melodie und Bass", async () => {
    vi.useFakeTimers();
    const audio = createFakeAudio();
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const music = await import("../src/music");

    music.startMusic();

    expect(audio.tones).toHaveLength(28);
    expect(audio.tones[0]).toMatchObject({
      type: "triangle",
      frequency: 440,
      startAt: 10.05,
    });
    expect(
      audio.tones.find((tone) => tone.frequency === 110)?.type,
    ).toBe("sine");
    expect(
      audio.tones.map((tone) => tone.frequency).slice(0, 6),
    ).toEqual([440, 523.25, 659.25, 880, 783.99, 659.25]);
  });

  it("startet nicht doppelt", async () => {
    vi.useFakeTimers();
    const audio = createFakeAudio();
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const music = await import("../src/music");

    music.startMusic();
    music.startMusic();

    expect(audio.tones).toHaveLength(28);
    expect(audio.contextCount()).toBe(1);
  });

  it("plant den nächsten Durchlauf rechtzeitig ein", async () => {
    vi.useFakeTimers();
    const audio = createFakeAudio();
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const music = await import("../src/music");

    music.startMusic();
    audio.clock.time = 18.5;
    vi.advanceTimersByTime(200);

    expect(audio.tones).toHaveLength(56);
  });
});

describe("setMusicLevel", () => {
  it("regelt im Menü lauter als im Spiel", async () => {
    vi.useFakeTimers();
    const audio = createFakeAudio();
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const music = await import("../src/music");

    music.setMusicLevel("game");
    music.startMusic();
    const master = audio.gains.find((gain) => gain.isMaster);
    expect(master?.calls.at(-1)).toMatchObject({
      kind: "linear",
      value: 0.12,
    });

    music.setMusicLevel("menu");
    expect(master?.calls.at(-1)).toMatchObject({
      kind: "linear",
      value: 0.5,
    });
  });

  it("hält den aktuellen Pegel während eines laufenden Fades", async () => {
    vi.useFakeTimers();
    const audio = createFakeAudio();
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const music = await import("../src/music");

    music.startMusic();
    music.setMusicLevel("game");

    const master = audio.gains.find((gain) => gain.isMaster);
    expect(master?.calls.slice(-2)).toMatchObject([
      { kind: "hold" },
      { kind: "linear", value: 0.12 },
    ]);
    // Kein hartes Setzen auf den alten Zielwert mitten im Fade.
    expect(
      master?.calls.some((call) => call.kind === "set" && call.value === 0.5),
    ).toBe(false);
  });

  it("hält den Pegel auch ohne cancelAndHoldAtTime", async () => {
    vi.useFakeTimers();
    const audio = createFakeAudio(10, { cancelAndHold: false });
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const music = await import("../src/music");

    music.startMusic();
    music.setMusicLevel("game");
    music.stopMusic();

    const master = audio.gains.find((gain) => gain.isMaster);
    expect(master?.calls.slice(2, 5)).toMatchObject([
      { kind: "cancel" },
      { kind: "set" },
      { kind: "linear", value: 0.12 },
    ]);
    expect(master?.calls.at(-1)).toMatchObject({
      kind: "linear",
      value: 0.0001,
    });
    expect(master?.calls.some((call) => call.kind === "hold")).toBe(false);
  });
});

describe("stopMusic", () => {
  it("blendet aus und plant keine weiteren Töne", async () => {
    vi.useFakeTimers();
    const audio = createFakeAudio();
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const music = await import("../src/music");

    music.startMusic();
    music.stopMusic();

    const master = audio.gains.find((gain) => gain.isMaster);
    expect(master?.calls.at(-1)).toMatchObject({
      kind: "linear",
      value: 0.0001,
    });
    expect(audio.tones[0]?.stopAt).toBeCloseTo(10.4);

    audio.clock.time += 20;
    vi.advanceTimersByTime(2000);
    expect(audio.tones).toHaveLength(28);
  });

  it("startet danach mit einem frischen Master-Gain", async () => {
    vi.useFakeTimers();
    const audio = createFakeAudio();
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const music = await import("../src/music");

    music.startMusic();
    music.stopMusic();
    const oldMaster = audio.gains.find((gain) => gain.isMaster);
    music.startMusic();

    const masters = audio.gains.filter((gain) => gain.isMaster);
    expect(masters).toHaveLength(2);
    expect(masters[1]?.calls[0]).toMatchObject({
      kind: "set",
      value: 0.0001,
    });
    expect(masters[1]?.calls.at(-1)).toMatchObject({
      kind: "linear",
      value: 0.5,
    });
    expect(audio.tones).toHaveLength(56);

    // Der alte Lauf wird erst nach dem Ausblenden getrennt.
    expect(oldMaster?.disconnectCalls).toBe(0);
    vi.advanceTimersByTime(500);
    expect(oldMaster?.disconnectCalls).toBe(1);
    expect(masters[1]?.disconnectCalls).toBe(0);
  });
});

describe("Musik ohne Web Audio", () => {
  it("bleibt stumm, ohne zu werfen", async () => {
    vi.stubGlobal("AudioContext", undefined);
    const music = await import("../src/music");

    expect(() => music.startMusic()).not.toThrow();
    expect(() => music.setMusicLevel("game")).not.toThrow();
    expect(() => music.stopMusic()).not.toThrow();
  });
});
