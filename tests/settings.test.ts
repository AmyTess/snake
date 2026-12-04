import { describe, expect, it } from "vitest";
import {
  isTempo,
  loadMusicEnabled,
  loadSoundEnabled,
  loadTempo,
  saveMusicEnabled,
  saveSoundEnabled,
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
  it("liefert ohne gespeicherten Wert das normale Tempo", () => {
    expect(loadTempo(createStorage())).toBe("normal");
  });

  it("liest ein gültiges Tempo", () => {
    expect(loadTempo(createStorage({ "snake.tempo": "slow" }))).toBe("slow");
    expect(loadTempo(createStorage({ "snake.tempo": "fast" }))).toBe("fast");
  });

  it("fällt bei kaputten Werten auf normal zurück", () => {
    expect(loadTempo(createStorage({ "snake.tempo": "turbo" }))).toBe("normal");
    expect(loadTempo(createStorage({ "snake.tempo": "" }))).toBe("normal");
  });

  it("liefert normal, wenn getItem wirft", () => {
    const storage: StorageLike = {
      getItem(): string | null {
        throw new Error("Storage gesperrt");
      },
      setItem(): void {},
    };

    expect(loadTempo(storage)).toBe("normal");
  });
});

describe("saveTempo", () => {
  it("schreibt das Tempo und lädt es danach wieder", () => {
    const storage = createStorage();

    saveTempo(storage, "fast");

    expect(storage.values.get("snake.tempo")).toBe("fast");
    expect(loadTempo(storage)).toBe("fast");
  });

  it("wirft nicht, wenn setItem wirft", () => {
    const storage: StorageLike = {
      getItem(): string | null {
        return null;
      },
      setItem(): void {
        throw new Error("Storage gesperrt");
      },
    };

    expect(() => saveTempo(storage, "slow")).not.toThrow();
  });
});

describe("isTempo", () => {
  it("erkennt nur die erlaubten Tempi", () => {
    expect(isTempo("slow")).toBe(true);
    expect(isTempo("normal")).toBe(true);
    expect(isTempo("fast")).toBe(true);
    expect(isTempo("turbo")).toBe(false);
    expect(isTempo("")).toBe(false);
  });
});

describe("loadSoundEnabled", () => {
  it("ist standardmäßig an", () => {
    expect(loadSoundEnabled(createStorage())).toBe(true);
  });

  it("liest den gespeicherten Zustand", () => {
    expect(loadSoundEnabled(createStorage({ "snake.sound": "on" }))).toBe(true);
    expect(loadSoundEnabled(createStorage({ "snake.sound": "off" }))).toBe(
      false,
    );
  });

  it("fällt bei kaputten Werten auf an zurück", () => {
    expect(loadSoundEnabled(createStorage({ "snake.sound": "vielleicht" }))).toBe(
      true,
    );
    expect(loadSoundEnabled(createStorage({ "snake.sound": "" }))).toBe(true);
  });

  it("liefert an, wenn getItem wirft", () => {
    const storage: StorageLike = {
      getItem(): string | null {
        throw new Error("Storage gesperrt");
      },
      setItem(): void {},
    };

    expect(loadSoundEnabled(storage)).toBe(true);
  });
});

describe("saveSoundEnabled", () => {
  it("speichert an und aus und lädt den Zustand wieder", () => {
    const storage = createStorage();

    saveSoundEnabled(storage, false);
    expect(storage.values.get("snake.sound")).toBe("off");
    expect(loadSoundEnabled(storage)).toBe(false);

    saveSoundEnabled(storage, true);
    expect(storage.values.get("snake.sound")).toBe("on");
    expect(loadSoundEnabled(storage)).toBe(true);
  });

  it("wirft nicht, wenn setItem wirft", () => {
    const storage: StorageLike = {
      getItem(): string | null {
        return null;
      },
      setItem(): void {
        throw new Error("Storage gesperrt");
      },
    };

    expect(() => saveSoundEnabled(storage, false)).not.toThrow();
  });
});

describe("loadMusicEnabled", () => {
  it("ist standardmäßig an", () => {
    expect(loadMusicEnabled(createStorage())).toBe(true);
  });

  it("liest den gespeicherten Zustand", () => {
    expect(loadMusicEnabled(createStorage({ "snake.music": "on" }))).toBe(true);
    expect(loadMusicEnabled(createStorage({ "snake.music": "off" }))).toBe(
      false,
    );
  });

  it("fällt bei kaputten Werten auf an zurück", () => {
    expect(loadMusicEnabled(createStorage({ "snake.music": "vielleicht" }))).toBe(
      true,
    );
    expect(loadMusicEnabled(createStorage({ "snake.music": "" }))).toBe(true);
  });

  it("liefert an, wenn getItem wirft", () => {
    const storage: StorageLike = {
      getItem(): string | null {
        throw new Error("Storage gesperrt");
      },
      setItem(): void {},
    };

    expect(loadMusicEnabled(storage)).toBe(true);
  });
});

describe("saveMusicEnabled", () => {
  it("speichert an und aus und lädt den Zustand wieder", () => {
    const storage = createStorage();

    saveMusicEnabled(storage, false);
    expect(storage.values.get("snake.music")).toBe("off");
    expect(loadMusicEnabled(storage)).toBe(false);

    saveMusicEnabled(storage, true);
    expect(storage.values.get("snake.music")).toBe("on");
    expect(loadMusicEnabled(storage)).toBe(true);
  });

  it("wirft nicht, wenn setItem wirft", () => {
    const storage: StorageLike = {
      getItem(): string | null {
        return null;
      },
      setItem(): void {
        throw new Error("Storage gesperrt");
      },
    };

    expect(() => saveMusicEnabled(storage, false)).not.toThrow();
  });
});
