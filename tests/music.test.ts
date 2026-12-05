import { afterEach, describe, expect, it, vi } from "vitest";
import { createFakeAudio } from "./fake-audio";

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("startMusic", () => {
  it("schedules a loop with melody and bass", async () => {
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
    expect(audio.tones.find((tone) => tone.frequency === 110)?.type).toBe("sine");
    expect(audio.tones.map((tone) => tone.frequency).slice(0, 6)).toEqual([
      440, 523.25, 659.25, 880, 783.99, 659.25,
    ]);
  });

  it("does not start twice", async () => {
    vi.useFakeTimers();
    const audio = createFakeAudio();
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const music = await import("../src/music");

    music.startMusic();
    music.startMusic();

    expect(audio.tones).toHaveLength(28);
    expect(audio.contextCount()).toBe(1);
  });

  it("schedules the next loop pass ahead of time", async () => {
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
  it("uses a louder gain in menu than in game", async () => {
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

  it("holds the current gain during a fade", async () => {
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
    // No hard jump back to the old target during the fade.
    expect(master?.calls.some((call) => call.kind === "set" && call.value === 0.5)).toBe(false);
  });

  it("holds the gain without cancelAndHoldAtTime", async () => {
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

describe("setMusicVolume", () => {
  it("scales menu and game gain by the volume factor", async () => {
    vi.useFakeTimers();
    const audio = createFakeAudio();
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const music = await import("../src/music");

    music.setMusicVolume(50);
    music.startMusic();
    const master = audio.gains.find((gain) => gain.isMaster);
    expect(master?.calls.at(-1)).toMatchObject({ kind: "linear", value: 0.25 });

    music.setMusicLevel("game");
    expect(master?.calls.at(-1)).toMatchObject({ kind: "linear", value: 0.06 });
  });

  it("fades to silence at volume 0", async () => {
    vi.useFakeTimers();
    const audio = createFakeAudio();
    vi.stubGlobal("AudioContext", audio.FakeAudioContext);
    const music = await import("../src/music");

    music.startMusic();
    music.setMusicVolume(0);

    const master = audio.gains.find((gain) => gain.isMaster);
    expect(master?.calls.at(-1)).toMatchObject({ kind: "linear", value: 0 });
  });
});

describe("stopMusic", () => {
  it("fades out and does not schedule more notes", async () => {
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

  it("creates a fresh master gain after a restart", async () => {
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
    expect(masters[1]?.calls[0]).toMatchObject({ kind: "set", value: 0.0001 });
    expect(masters[1]?.calls.at(-1)).toMatchObject({ kind: "linear", value: 0.5 });
    expect(audio.tones).toHaveLength(56);

    // The old run is disconnected only after the fade-out.
    expect(oldMaster?.disconnectCalls).toBe(0);
    vi.advanceTimersByTime(500);
    expect(oldMaster?.disconnectCalls).toBe(1);
    expect(masters[1]?.disconnectCalls).toBe(0);
  });
});

describe("Music without Web Audio", () => {
  it("stays silent without throwing", async () => {
    vi.stubGlobal("AudioContext", undefined);
    const music = await import("../src/music");

    expect(() => music.startMusic()).not.toThrow();
    expect(() => music.setMusicLevel("game")).not.toThrow();
    expect(() => music.setMusicVolume(30)).not.toThrow();
    expect(() => music.stopMusic()).not.toThrow();
  });
});
