import { describe, expect, it } from "vitest";
import {
  isBoardSize,
  isLanguage,
  isMode,
  isTempo,
  isTheme,
  isTimeAttackDuration,
  loadBoardSize,
  loadLanguage,
  loadMode,
  loadMusicVolume,
  loadSoundVolume,
  loadTempo,
  loadTheme,
  loadTimeAttackDuration,
  saveBoardSize,
  saveLanguage,
  saveMode,
  saveMusicVolume,
  saveSoundVolume,
  saveTempo,
  saveTheme,
  saveTimeAttackDuration,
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

describe("loadMode", () => {
  it("returns classic when no value is stored", () => {
    expect(loadMode(createStorage())).toBe("classic");
  });

  it("reads a valid mode", () => {
    expect(loadMode(createStorage({ "snake.mode": "classic" }))).toBe("classic");
    expect(loadMode(createStorage({ "snake.mode": "endless" }))).toBe("endless");
    expect(loadMode(createStorage({ "snake.mode": "time_attack" }))).toBe(
      "time_attack",
    );
  });

  it("falls back to classic for broken values", () => {
    expect(loadMode(createStorage({ "snake.mode": "time-attack" }))).toBe(
      "classic",
    );
    expect(loadMode(createStorage({ "snake.mode": "" }))).toBe("classic");
  });

  it("returns classic when getItem throws", () => {
    const storage: StorageLike = {
      getItem(): string | null {
        throw new Error("Storage blocked");
      },
      setItem(): void {},
    };

    expect(loadMode(storage)).toBe("classic");
  });
});

describe("saveMode", () => {
  it("writes the mode and reads it back", () => {
    const storage = createStorage();

    saveMode(storage, "endless");

    expect(storage.values.get("snake.mode")).toBe("endless");
    expect(loadMode(storage)).toBe("endless");
  });

  it("stores time attack", () => {
    const storage = createStorage();

    saveMode(storage, "time_attack");

    expect(storage.values.get("snake.mode")).toBe("time_attack");
    expect(loadMode(storage)).toBe("time_attack");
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

    expect(() => saveMode(storage, "endless")).not.toThrow();
  });
});

describe("isMode", () => {
  it("recognizes only allowed modes", () => {
    expect(isMode("classic")).toBe(true);
    expect(isMode("endless")).toBe(true);
    expect(isMode("time_attack")).toBe(true);
    expect(isMode("time-attack")).toBe(false);
    expect(isMode("")).toBe(false);
  });
});

describe("loadTimeAttackDuration", () => {
  it("returns 60 seconds when no value is stored", () => {
    expect(loadTimeAttackDuration(createStorage())).toBe(60);
  });

  it("reads a valid duration", () => {
    expect(loadTimeAttackDuration(createStorage({ "snake.time-attack-duration": "60" }))).toBe(60);
    expect(loadTimeAttackDuration(createStorage({ "snake.time-attack-duration": "90" }))).toBe(90);
    expect(loadTimeAttackDuration(createStorage({ "snake.time-attack-duration": "120" }))).toBe(120);
  });

  it("falls back to 60 for invalid or broken values", () => {
    expect(loadTimeAttackDuration(createStorage({ "snake.time-attack-duration": "45" }))).toBe(60);
    expect(loadTimeAttackDuration(createStorage({ "snake.time-attack-duration": "abc" }))).toBe(60);
    expect(loadTimeAttackDuration(createStorage({ "snake.time-attack-duration": "" }))).toBe(60);
  });

  it("returns 60 when getItem throws", () => {
    const storage: StorageLike = {
      getItem(): string | null {
        throw new Error("Storage blocked");
      },
      setItem(): void {},
    };

    expect(loadTimeAttackDuration(storage)).toBe(60);
  });
});

describe("saveTimeAttackDuration", () => {
  it("writes the duration and reads it back", () => {
    const storage = createStorage();

    saveTimeAttackDuration(storage, 120);

    expect(storage.values.get("snake.time-attack-duration")).toBe("120");
    expect(loadTimeAttackDuration(storage)).toBe(120);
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

    expect(() => saveTimeAttackDuration(storage, 90)).not.toThrow();
  });
});

describe("isTimeAttackDuration", () => {
  it("recognizes only allowed durations", () => {
    expect(isTimeAttackDuration(60)).toBe(true);
    expect(isTimeAttackDuration(90)).toBe(true);
    expect(isTimeAttackDuration(120)).toBe(true);
    expect(isTimeAttackDuration(30)).toBe(false);
    expect(isTimeAttackDuration(61)).toBe(false);
  });
});

describe("loadLanguage", () => {
  it("defaults to English when no value is stored", () => {
    expect(loadLanguage(createStorage())).toBe("en");
  });

  it("reads a valid language", () => {
    expect(loadLanguage(createStorage({ "snake.language": "en" }))).toBe("en");
    expect(loadLanguage(createStorage({ "snake.language": "de" }))).toBe("de");
  });

  it("falls back to English for broken values", () => {
    expect(loadLanguage(createStorage({ "snake.language": "fr" }))).toBe("en");
    expect(loadLanguage(createStorage({ "snake.language": "" }))).toBe("en");
  });

  it("returns English when getItem throws", () => {
    const storage: StorageLike = {
      getItem(): string | null {
        throw new Error("Storage blocked");
      },
      setItem(): void {},
    };

    expect(loadLanguage(storage)).toBe("en");
  });
});

describe("saveLanguage", () => {
  it("writes the language and reads it back", () => {
    const storage = createStorage();

    saveLanguage(storage, "de");

    expect(storage.values.get("snake.language")).toBe("de");
    expect(loadLanguage(storage)).toBe("de");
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

    expect(() => saveLanguage(storage, "de")).not.toThrow();
  });
});

describe("isLanguage", () => {
  it("recognizes only allowed languages", () => {
    expect(isLanguage("en")).toBe(true);
    expect(isLanguage("de")).toBe(true);
    expect(isLanguage("fr")).toBe(false);
    expect(isLanguage("")).toBe(false);
  });
});

describe("loadTheme", () => {
  it("defaults to dark when no value is stored", () => {
    expect(loadTheme(createStorage())).toBe("dark");
  });

  it("reads a valid theme", () => {
    expect(loadTheme(createStorage({ "snake.theme": "dark" }))).toBe("dark");
    expect(loadTheme(createStorage({ "snake.theme": "light" }))).toBe("light");
    expect(loadTheme(createStorage({ "snake.theme": "high_contrast" }))).toBe(
      "high_contrast",
    );
  });

  it("falls back to dark for broken values", () => {
    expect(loadTheme(createStorage({ "snake.theme": "neon" }))).toBe("dark");
    expect(loadTheme(createStorage({ "snake.theme": "" }))).toBe("dark");
  });

  it("returns dark when getItem throws", () => {
    const storage: StorageLike = {
      getItem(): string | null {
        throw new Error("Storage blocked");
      },
      setItem(): void {},
    };

    expect(loadTheme(storage)).toBe("dark");
  });
});

describe("saveTheme", () => {
  it("writes the theme and reads it back", () => {
    const storage = createStorage();

    saveTheme(storage, "light");

    expect(storage.values.get("snake.theme")).toBe("light");
    expect(loadTheme(storage)).toBe("light");
  });

  it("stores high contrast", () => {
    const storage = createStorage();

    saveTheme(storage, "high_contrast");

    expect(storage.values.get("snake.theme")).toBe("high_contrast");
    expect(loadTheme(storage)).toBe("high_contrast");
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

    expect(() => saveTheme(storage, "high_contrast")).not.toThrow();
  });
});

describe("isTheme", () => {
  it("recognizes only allowed themes", () => {
    expect(isTheme("dark")).toBe(true);
    expect(isTheme("light")).toBe(true);
    expect(isTheme("high_contrast")).toBe(true);
    expect(isTheme("blue")).toBe(false);
    expect(isTheme("")).toBe(false);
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

describe("loadBoardSize", () => {
  it("defaults to medium when no value is stored", () => {
    expect(loadBoardSize(createStorage())).toBe("medium");
  });

  it("reads a valid board size", () => {
    expect(loadBoardSize(createStorage({ "snake.board-size": "small" }))).toBe("small");
    expect(loadBoardSize(createStorage({ "snake.board-size": "medium" }))).toBe("medium");
    expect(loadBoardSize(createStorage({ "snake.board-size": "large" }))).toBe("large");
  });

  it("falls back to medium for broken values", () => {
    expect(loadBoardSize(createStorage({ "snake.board-size": "huge" }))).toBe("medium");
    expect(loadBoardSize(createStorage({ "snake.board-size": "" }))).toBe("medium");
  });

  it("returns medium when getItem throws", () => {
    const storage: StorageLike = {
      getItem(): string | null {
        throw new Error("Storage blocked");
      },
      setItem(): void {},
    };

    expect(loadBoardSize(storage)).toBe("medium");
  });
});

describe("saveBoardSize", () => {
  it("writes the board size and reads it back", () => {
    const storage = createStorage();

    saveBoardSize(storage, "small");

    expect(storage.values.get("snake.board-size")).toBe("small");
    expect(loadBoardSize(storage)).toBe("small");
  });

  it("stores large", () => {
    const storage = createStorage();

    saveBoardSize(storage, "large");

    expect(storage.values.get("snake.board-size")).toBe("large");
    expect(loadBoardSize(storage)).toBe("large");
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

    expect(() => saveBoardSize(storage, "large")).not.toThrow();
  });
});

describe("isBoardSize", () => {
  it("recognizes only allowed board sizes", () => {
    expect(isBoardSize("small")).toBe(true);
    expect(isBoardSize("medium")).toBe(true);
    expect(isBoardSize("large")).toBe(true);
    expect(isBoardSize("huge")).toBe(false);
    expect(isBoardSize("20x20")).toBe(false);
    expect(isBoardSize("")).toBe(false);
  });
});
