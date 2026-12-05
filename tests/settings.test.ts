import { describe, expect, it } from "vitest";
import {
  isTempo,
  loadMusicVolume,
  loadSoundVolume,
  loadTempo,
  saveMusicVolume,
  saveSoundVolume,
  saveTempo,
} from "../src/settings";
import type { StorageLike } from "../src/storage";

interface FakeStorage extends StorageLike {
  values: Map<string, string>;
  setItemCalls: number;
}

function createStorage(initial: Record<string, string> = {}): FakeStorage {
  const values = new Map(Object.entries(initial));
  const storage: FakeStorage = {
    values,
    setItemCalls: 0,
    getItem(key: string): string | null {
      return values.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      storage.setItemCalls += 1;
      values.set(key, value);
    },
  };

  return storage;
}

describe("loadTempo", () => {
  it("returns normal tempo when no value is stored", () => {
    expect(loadTempo(createStorage())).toBe("normal");
  });

  it("reads a valid tempo", () => {
    expect(loadTempo(createStorage({ "snake.tempo": "slow" }))).toBe("slow");
    expect(loadTempo(createStorage({ "snake.tempo": "fast" }))).toBe("fast");
  });

  it("falls back to normal for broken values", () => {
    expect(loadTempo(createStorage({ "snake.tempo": "turbo" }))).toBe("normal");
    expect(loadTempo(createStorage({ "snake.tempo": "" }))).toBe("normal");
  });

  it("returns normal when getItem throws", () => {
    const storage: StorageLike = {
      getItem(): string | null {
        throw new Error("Storage blocked");
      },
      setItem(): void {},
    };

    expect(loadTempo(storage)).toBe("normal");
  });
});

describe("saveTempo", () => {
  it("writes the tempo and reads it back", () => {
    const storage = createStorage();

    saveTempo(storage, "fast");

    expect(storage.values.get("snake.tempo")).toBe("fast");
    expect(loadTempo(storage)).toBe("fast");
  });

  it("does not throw when setItem throws", () => {
    const storage: StorageLike = {
      getItem(): string | null {
        return null;
      },
      setItem(): void {
        throw new Error("Storage blocked");
      },
    };

    expect(() => saveTempo(storage, "slow")).not.toThrow();
  });
});

describe("isTempo", () => {
  it("recognizes only allowed tempos", () => {
    expect(isTempo("slow")).toBe(true);
    expect(isTempo("normal")).toBe(true);
    expect(isTempo("fast")).toBe(true);
    expect(isTempo("turbo")).toBe(false);
    expect(isTempo("")).toBe(false);
  });
});

describe("loadSoundVolume", () => {
  it("defaults to 100", () => {
    expect(loadSoundVolume(createStorage())).toBe(100);
  });

  it("reads a stored volume", () => {
    expect(loadSoundVolume(createStorage({ "snake.sound-volume": "40" }))).toBe(40);
    expect(loadSoundVolume(createStorage({ "snake.sound-volume": "0" }))).toBe(0);
  });

  it("maps the legacy on/off setting", () => {
    expect(loadSoundVolume(createStorage({ "snake.sound": "off" }))).toBe(0);
    expect(loadSoundVolume(createStorage({ "snake.sound": "on" }))).toBe(100);
  });

  it("clamps out-of-range and broken values", () => {
    expect(loadSoundVolume(createStorage({ "snake.sound-volume": "150" }))).toBe(100);
    expect(loadSoundVolume(createStorage({ "snake.sound-volume": "-2" }))).toBe(0);
    expect(loadSoundVolume(createStorage({ "snake.sound-volume": "loud" }))).toBe(100);
    expect(loadSoundVolume(createStorage({ "snake.sound": "maybe" }))).toBe(100);
  });

  it("returns 100 when getItem throws", () => {
    const storage: StorageLike = {
      getItem(): string | null {
        throw new Error("Storage blocked");
      },
      setItem(): void {},
    };

    expect(loadSoundVolume(storage)).toBe(100);
  });
});

describe("saveSoundVolume", () => {
  it("stores the volume and reads it back", () => {
    const storage = createStorage({ "snake.sound": "off" });

    saveSoundVolume(storage, 35);
    expect(storage.values.get("snake.sound-volume")).toBe("35");
    expect(loadSoundVolume(storage)).toBe(35);

    saveSoundVolume(storage, 0);
    expect(storage.values.get("snake.sound-volume")).toBe("0");
    expect(loadSoundVolume(storage)).toBe(0);
  });

  it("clamps stored values", () => {
    const storage = createStorage();

    saveSoundVolume(storage, 999);
    expect(storage.values.get("snake.sound-volume")).toBe("100");
  });

  it("does not throw when setItem throws", () => {
    const storage: StorageLike = {
      getItem(): string | null {
        return null;
      },
      setItem(): void {
        throw new Error("Storage blocked");
      },
    };

    expect(() => saveSoundVolume(storage, 20)).not.toThrow();
  });
});

describe("loadMusicVolume", () => {
  it("defaults to 100", () => {
    expect(loadMusicVolume(createStorage())).toBe(100);
  });

  it("reads a stored volume", () => {
    expect(loadMusicVolume(createStorage({ "snake.music-volume": "25" }))).toBe(25);
  });

  it("maps the legacy on/off setting", () => {
    expect(loadMusicVolume(createStorage({ "snake.music": "off" }))).toBe(0);
    expect(loadMusicVolume(createStorage({ "snake.music": "on" }))).toBe(100);
  });

  it("falls back to default for broken values", () => {
    expect(loadMusicVolume(createStorage({ "snake.music-volume": "nope" }))).toBe(100);
  });
});

describe("saveMusicVolume", () => {
  it("stores the volume and reads it back", () => {
    const storage = createStorage({ "snake.music": "off" });

    saveMusicVolume(storage, 60);
    expect(storage.values.get("snake.music-volume")).toBe("60");
    expect(loadMusicVolume(storage)).toBe(60);

    saveMusicVolume(storage, 0);
    expect(storage.values.get("snake.music-volume")).toBe("0");
    expect(loadMusicVolume(storage)).toBe(0);
  });

  it("does not throw when setItem throws", () => {
    const storage: StorageLike = {
      getItem(): string | null {
        return null;
      },
      setItem(): void {
        throw new Error("Storage blocked");
      },
    };

    expect(() => saveMusicVolume(storage, 0)).not.toThrow();
  });
});
