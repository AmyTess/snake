import { describe, expect, it } from "vitest";
import { DEFAULT_PLAYER_NAME, MAX_PLAYER_NAME_LENGTH } from "../src/config";
import {
  defaultPlayerName,
  loadPlayerName,
  normalizePlayerName,
  savePlayerName,
} from "../src/player-name";
import type { StorageLike } from "../src/storage";

interface FakeStorage extends StorageLike {
  values: Map<string, string>;
}

function createStorage(initial: Record<string, string> = {}): FakeStorage {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem(key: string): string | null {
      return values.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      values.set(key, value);
    },
  };
}

describe("defaultPlayerName", () => {
  it("uses the English and German fallbacks", () => {
    expect(defaultPlayerName("en")).toBe("Player");
    expect(defaultPlayerName("de")).toBe("Spieler");
    expect(defaultPlayerName("en")).toBe(DEFAULT_PLAYER_NAME);
  });
});

describe("normalizePlayerName", () => {
  it("trims surrounding whitespace", () => {
    expect(normalizePlayerName("  Ada  ")).toBe("Ada");
  });

  it("shortens long names", () => {
    const tooLong = "A".repeat(MAX_PLAYER_NAME_LENGTH + 5);

    expect(normalizePlayerName(tooLong)).toBe(
      "A".repeat(MAX_PLAYER_NAME_LENGTH),
    );
  });

  it.each(["", "   "])("replaces the empty name %j", (name) => {
    expect(normalizePlayerName(name)).toBe(DEFAULT_PLAYER_NAME);
  });

  it("uses the German default name for German", () => {
    expect(normalizePlayerName("   ", "de")).toBe("Spieler");
  });
});

describe("loadPlayerName", () => {
  it("returns the default name when nothing is stored", () => {
    expect(loadPlayerName(createStorage())).toBe(DEFAULT_PLAYER_NAME);
  });

  it("returns the German default name for German", () => {
    expect(loadPlayerName(createStorage(), "de")).toBe("Spieler");
  });

  it("reads and trims the stored name", () => {
    expect(loadPlayerName(createStorage({ "snake.player-name": "  Ada  " }))).toBe(
      "Ada",
    );
  });

  it("returns the default name when getItem throws", () => {
    const storage: StorageLike = {
      getItem(): string | null {
        throw new Error("Storage locked");
      },
      setItem(): void {},
    };

    expect(loadPlayerName(storage)).toBe(DEFAULT_PLAYER_NAME);
  });
});

describe("savePlayerName", () => {
  it("saves the trimmed name", () => {
    const storage = createStorage();

    savePlayerName(storage, "  Ada  ");

    expect(storage.values.get("snake.player-name")).toBe("Ada");
  });

  it("does not throw when setItem throws", () => {
    const storage: StorageLike = {
      getItem(): string | null {
        return null;
      },
      setItem(): void {
        throw new Error("Storage locked");
      },
    };

    expect(() => savePlayerName(storage, "Ada")).not.toThrow();
  });
});
