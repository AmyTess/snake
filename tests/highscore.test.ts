import { describe, expect, it } from "vitest";
import { MAX_SCORES } from "../src/config";
import {
  loadHighscore,
  loadScores,
  recordScore,
  resetHighscore,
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

describe("loadScores", () => {
  it("liefert eine leere Liste, wenn noch nichts gespeichert ist", () => {
    expect(loadScores(createStorage())).toEqual([]);
  });

  it("liest gespeicherte Scores und sortiert sie absteigend", () => {
    const storage = createStorage({ "snake.scores": "[4,9,1]" });

    expect(loadScores(storage)).toEqual([9, 4, 1]);
  });

  it("behält nur die besten fünf Einträge", () => {
    const storage = createStorage({ "snake.scores": "[1,2,3,4,5,6,7]" });

    expect(loadScores(storage)).toEqual([7, 6, 5, 4, 3]);
    expect(loadScores(storage)).toHaveLength(MAX_SCORES);
  });

  it("ignoriert ungültige Einträge", () => {
    const storage = createStorage({
      "snake.scores": "[5,-2,3.5,\"7\",null,0,8]",
    });

    expect(loadScores(storage)).toEqual([8, 5]);
  });

  it("übernimmt den alten Einzel-Highscore als ersten Eintrag", () => {
    const storage = createStorage({ "snake.highscore": "42" });

    expect(loadScores(storage)).toEqual([42]);
  });

  it("bevorzugt die neue Liste gegenüber dem alten Highscore", () => {
    const storage = createStorage({
      "snake.scores": "[5]",
      "snake.highscore": "42",
    });

    expect(loadScores(storage)).toEqual([5]);
  });

  it("fällt bei kaputtem JSON auf den alten Highscore zurück", () => {
    const storage = createStorage({
      "snake.scores": "kaputt",
      "snake.highscore": "12",
    });

    expect(loadScores(storage)).toEqual([12]);
  });

  it("liefert eine leere Liste, wenn getItem wirft", () => {
    const storage: HighscoreStorage = {
      getItem(): string | null {
        throw new Error("Storage gesperrt");
      },
      setItem(): void {},
    };

    expect(loadScores(storage)).toEqual([]);
  });
});

describe("loadHighscore", () => {
  it("liefert 0, wenn noch kein Wert gespeichert ist", () => {
    expect(loadHighscore(createStorage())).toBe(0);
  });

  it("liest den besten Eintrag der Liste", () => {
    expect(
      loadHighscore(createStorage({ "snake.scores": "[3,9,5]" })),
    ).toBe(9);
  });

  it("liest einen einzelnen Highscore aus früheren Versionen", () => {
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

describe("recordScore", () => {
  it("speichert den ersten Score und gibt die Liste zurück", () => {
    const storage = createStorage();

    expect(recordScore(storage, 7)).toEqual([7]);
    expect(storage.values.get("snake.scores")).toBe("[7]");
    expect(storage.values.get("snake.highscore")).toBe("7");
    expect(loadScores(storage)).toEqual([7]);
    expect(storage.setItemCalls).toBe(2);
  });

  it("sortiert neue Scores ein und behält nur die besten fünf", () => {
    const storage = createStorage({ "snake.scores": "[9,5,3,2,1]" });

    expect(recordScore(storage, 7)).toEqual([9, 7, 5, 3, 2]);
  });

  it("behält gleiche Scores als eigene Einträge", () => {
    const storage = createStorage({ "snake.scores": "[7]" });

    expect(recordScore(storage, 7)).toEqual([7, 7]);
  });

  it("ignoriert Scores, die keine positive Ganzzahl sind", () => {
    const storage = createStorage({ "snake.scores": "[7]" });

    expect(recordScore(storage, 0)).toEqual([7]);
    expect(recordScore(storage, -1)).toEqual([7]);
    expect(recordScore(storage, 2.5)).toEqual([7]);
    expect(storage.setItemCalls).toBe(0);
  });

  it("übernimmt den alten Highscore in die neue Liste", () => {
    const storage = createStorage({ "snake.highscore": "42" });

    expect(recordScore(storage, 7)).toEqual([42, 7]);
    expect(storage.values.get("snake.scores")).toBe("[42,7]");
  });

  it("liefert die neue Liste auch, wenn setItem wirft", () => {
    const storage: HighscoreStorage = {
      getItem(): string | null {
        return null;
      },
      setItem(): void {
        throw new Error("Storage gesperrt");
      },
    };

    expect(recordScore(storage, 7)).toEqual([7]);
  });
});

describe("resetHighscore", () => {
  it("leert die Bestenliste und den alten Highscore", () => {
    const storage = createStorage({
      "snake.scores": "[9,7]",
      "snake.highscore": "9",
    });

    resetHighscore(storage);

    expect(storage.values.get("snake.scores")).toBe("[]");
    expect(storage.values.get("snake.highscore")).toBe("0");
    expect(loadScores(storage)).toEqual([]);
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
