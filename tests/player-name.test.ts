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
  it("entfernt Leerzeichen am Rand", () => {
    expect(normalizePlayerName("  Ada  ")).toBe("Ada");
  });

  it("kürzt lange Namen", () => {
    const tooLong = "A".repeat(MAX_PLAYER_NAME_LENGTH + 5);

    expect(normalizePlayerName(tooLong)).toBe(
      "A".repeat(MAX_PLAYER_NAME_LENGTH),
    );
  });

  it.each(["", "   "])("ersetzt den leeren Namen %j", (name) => {
    expect(normalizePlayerName(name)).toBe(DEFAULT_PLAYER_NAME);
  });

  it("nutzt bei Deutsch den deutschen Standardnamen", () => {
    expect(normalizePlayerName("   ", "de")).toBe("Spieler");
  });
});

describe("loadPlayerName", () => {
  it("liefert den Standardnamen, wenn nichts gespeichert ist", () => {
    expect(loadPlayerName(createStorage())).toBe(DEFAULT_PLAYER_NAME);
  });

  it("liefert den deutschen Standardnamen bei Deutsch", () => {
    expect(loadPlayerName(createStorage(), "de")).toBe("Spieler");
  });

  it("liest und bereinigt den gespeicherten Namen", () => {
    expect(loadPlayerName(createStorage({ "snake.player-name": "  Ada  " }))).toBe(
      "Ada",
    );
  });

  it("liefert den Standardnamen, wenn getItem wirft", () => {
    const storage: StorageLike = {
      getItem(): string | null {
        throw new Error("Storage gesperrt");
      },
      setItem(): void {},
    };

    expect(loadPlayerName(storage)).toBe(DEFAULT_PLAYER_NAME);
  });
});

describe("savePlayerName", () => {
  it("speichert den bereinigten Namen", () => {
    const storage = createStorage();

    savePlayerName(storage, "  Ada  ");

    expect(storage.values.get("snake.player-name")).toBe("Ada");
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

    expect(() => savePlayerName(storage, "Ada")).not.toThrow();
  });
});
