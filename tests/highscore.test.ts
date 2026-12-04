import { describe, expect, it } from "vitest";
import {
  loadHighscore,
  resetHighscore,
  updateHighscore,
} from "../src/highscore";
import type { HighscoreStorage } from "../src/highscore";

interface FakeStorage extends HighscoreStorage {
  values: Map<string, string>;
  setItemCalls: number;
}

/**
 * Kleiner Ersatz für `localStorage`. `setItemCalls` macht sichtbar, ob eine
 * Funktion tatsächlich geschrieben hat.
 */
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

describe("loadHighscore", () => {
  it("liefert 0, wenn noch kein Wert gespeichert ist", () => {
    expect(loadHighscore(createStorage())).toBe(0);
  });

  it("liest eine gespeicherte Ganzzahl", () => {
    expect(loadHighscore(createStorage({ "snake.highscore": "42" }))).toBe(42);
    expect(loadHighscore(createStorage({ "snake.highscore": "0" }))).toBe(0);
  });

  it.each(["abc", "", "3.7", "-5", "Infinity"])(
    "liefert für den kaputten Wert %j 0",
    (raw) => {
      expect(loadHighscore(createStorage({ "snake.highscore": raw }))).toBe(0);
    },
  );

  it("liefert 0, wenn getItem wirft", () => {
    const storage: HighscoreStorage = {
      getItem(): string | null {
        throw new Error("Storage gesperrt");
      },
      setItem(): void {},
    };

    expect(loadHighscore(storage)).toBe(0);
  });
});

describe("updateHighscore", () => {
  it("speichert einen höheren Score und gibt ihn zurück", () => {
    const storage = createStorage({ "snake.highscore": "3" });

    expect(updateHighscore(storage, 7)).toBe(7);
    expect(storage.values.get("snake.highscore")).toBe("7");
    expect(storage.setItemCalls).toBe(1);
  });

  it("schreibt nichts, wenn der Score gleich oder niedriger ist", () => {
    const equal = createStorage({ "snake.highscore": "7" });
    expect(updateHighscore(equal, 7)).toBe(7);
    expect(equal.setItemCalls).toBe(0);

    const lower = createStorage({ "snake.highscore": "7" });
    expect(updateHighscore(lower, 4)).toBe(7);
    expect(lower.setItemCalls).toBe(0);
  });

  it("überschreibt einen kaputten Altbestand mit einem höheren Score", () => {
    const storage = createStorage({ "snake.highscore": "abc" });

    expect(updateHighscore(storage, 5)).toBe(5);
    expect(storage.values.get("snake.highscore")).toBe("5");
  });

  it("speichert einen Score von 0 nicht auf leerem Storage", () => {
    const storage = createStorage();

    expect(updateHighscore(storage, 0)).toBe(0);
    expect(storage.setItemCalls).toBe(0);
  });

  it("wirft nicht und liefert den Score, wenn setItem wirft", () => {
    const storage: HighscoreStorage = {
      getItem(): string | null {
        return "3";
      },
      setItem(): void {
        throw new Error("Storage gesperrt");
      },
    };

    expect(updateHighscore(storage, 7)).toBe(7);
  });
});

describe("resetHighscore", () => {
  it("schreibt 0 und lädt danach 0", () => {
    const storage = createStorage({ "snake.highscore": "42" });

    resetHighscore(storage);

    expect(storage.values.get("snake.highscore")).toBe("0");
    expect(loadHighscore(storage)).toBe(0);
  });

  it("wirft nicht, wenn setItem wirft", () => {
    const storage: HighscoreStorage = {
      getItem(): string | null {
        return "42";
      },
      setItem(): void {
        throw new Error("Storage gesperrt");
      },
    };

    expect(() => resetHighscore(storage)).not.toThrow();
  });
});
