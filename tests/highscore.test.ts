import { describe, expect, it } from "vitest";
import { DEFAULT_PLAYER_NAME, MAX_SCORES } from "../src/config";
import {
  loadHighscore,
  loadScores,
  qualifiesForScores,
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

  it("liest gespeicherte Einträge und sortiert sie absteigend", () => {
    const storage = createStorage({
      "snake.scores": JSON.stringify([
        { name: "Bea", score: 4 },
        { name: "Ada", score: 9 },
        { name: "Cem", score: 1 },
      ]),
    });

    expect(loadScores(storage)).toEqual([
      { name: "Ada", score: 9 },
      { name: "Bea", score: 4 },
      { name: "Cem", score: 1 },
    ]);
  });

  it("behält nur die besten fünf Einträge", () => {
    const raw = [1, 2, 3, 4, 5, 6, 7].map((score) => ({
      name: "Ada",
      score,
    }));
    const storage = createStorage({ "snake.scores": JSON.stringify(raw) });

    expect(loadScores(storage).map((entry) => entry.score)).toEqual([
      7, 6, 5, 4, 3,
    ]);
    expect(loadScores(storage)).toHaveLength(MAX_SCORES);
  });

  it("übernimmt eine alte Liste aus reinen Punktzahlen", () => {
    const storage = createStorage({ "snake.scores": "[4,9,1]" });

    expect(loadScores(storage)).toEqual([
      { name: DEFAULT_PLAYER_NAME, score: 9 },
      { name: DEFAULT_PLAYER_NAME, score: 4 },
      { name: DEFAULT_PLAYER_NAME, score: 1 },
    ]);
  });

  it("ignoriert ungültige Einträge", () => {
    const storage = createStorage({
      "snake.scores": JSON.stringify([
        5,
        -2,
        3.5,
        "7",
        null,
        0,
        8,
        { name: "Ada", score: 6 },
        { name: "Bea", score: 2.5 },
        { name: "Cem" },
        { score: 4 },
      ]),
    });

    expect(loadScores(storage)).toEqual([
      { name: DEFAULT_PLAYER_NAME, score: 8 },
      { name: "Ada", score: 6 },
      { name: DEFAULT_PLAYER_NAME, score: 5 },
      { name: DEFAULT_PLAYER_NAME, score: 4 },
    ]);
  });

  it("bereinigt Namen und ersetzt leere Namen", () => {
    const storage = createStorage({
      "snake.scores": JSON.stringify([
        { name: "  Ada  ", score: 5 },
        { name: "", score: 3 },
        { name: 42, score: 2 },
      ]),
    });

    expect(loadScores(storage)).toEqual([
      { name: "Ada", score: 5 },
      { name: DEFAULT_PLAYER_NAME, score: 3 },
      { name: DEFAULT_PLAYER_NAME, score: 2 },
    ]);
  });

  it("übernimmt den alten Einzel-Highscore als ersten Eintrag", () => {
    const storage = createStorage({ "snake.highscore": "42" });

    expect(loadScores(storage)).toEqual([
      { name: DEFAULT_PLAYER_NAME, score: 42 },
    ]);
  });

  it("bevorzugt die neue Liste gegenüber dem alten Highscore", () => {
    const storage = createStorage({
      "snake.scores": JSON.stringify([{ name: "Ada", score: 5 }]),
      "snake.highscore": "42",
    });

    expect(loadScores(storage)).toEqual([{ name: "Ada", score: 5 }]);
  });

  it("lässt nach einem Reset keinen alten Highscore zurückkehren", () => {
    const storage = createStorage({
      "snake.scores": "[]",
      "snake.highscore": "42",
    });

    expect(loadScores(storage)).toEqual([]);
  });

  it("fällt bei kaputtem JSON auf den alten Highscore zurück", () => {
    const storage = createStorage({
      "snake.scores": "kaputt",
      "snake.highscore": "12",
    });

    expect(loadScores(storage)).toEqual([
      { name: DEFAULT_PLAYER_NAME, score: 12 },
    ]);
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
    const storage = createStorage({
      "snake.scores": JSON.stringify([
        { name: "Ada", score: 3 },
        { name: "Bea", score: 9 },
        { name: "Cem", score: 5 },
      ]),
    });

    expect(loadHighscore(storage)).toBe(9);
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

describe("qualifiesForScores", () => {
  it("nimmt einen Score an, solange die Liste nicht voll ist", () => {
    expect(qualifiesForScores(createStorage(), 1)).toBe(true);
  });

  it("ignoriert Scores, die keine positive Ganzzahl sind", () => {
    expect(qualifiesForScores(createStorage(), 0)).toBe(false);
    expect(qualifiesForScores(createStorage(), -1)).toBe(false);
    expect(qualifiesForScores(createStorage(), 2.5)).toBe(false);
  });

  it("nimmt einen höheren Score in eine volle Liste auf", () => {
    const storage = createStorage({
      "snake.scores": "[9,7,5,3,1]",
    });

    expect(qualifiesForScores(storage, 2)).toBe(true);
  });

  it("lehnt einen Score auf dem letzten Platz ab", () => {
    const storage = createStorage({
      "snake.scores": "[9,7,5,3,1]",
    });

    expect(qualifiesForScores(storage, 1)).toBe(false);
  });

  it("lehnt einen Score unterhalb der vollen Liste ab", () => {
    const storage = createStorage({
      "snake.scores": "[9,7,5,3,1]",
    });

    expect(qualifiesForScores(storage, 0)).toBe(false);
  });
});

describe("recordScore", () => {
  it("speichert den ersten Score mit Namen und gibt die Liste zurück", () => {
    const storage = createStorage();

    expect(recordScore(storage, "Ada", 7)).toEqual([{ name: "Ada", score: 7 }]);
    expect(storage.values.get("snake.scores")).toBe(
      JSON.stringify([{ name: "Ada", score: 7 }]),
    );
    expect(storage.values.get("snake.highscore")).toBe("7");
    expect(loadScores(storage)).toEqual([{ name: "Ada", score: 7 }]);
    expect(storage.setItemCalls).toBe(2);
  });

  it("sortiert neue Scores ein und behält nur die besten fünf", () => {
    const storage = createStorage({ "snake.scores": "[9,5,3,2,1]" });

    expect(recordScore(storage, "Ada", 7).map((entry) => entry.score)).toEqual([
      9, 7, 5, 3, 2,
    ]);
  });

  it("behält gleiche Scores als eigene Einträge", () => {
    const storage = createStorage({
      "snake.scores": JSON.stringify([{ name: "Ada", score: 7 }]),
    });

    expect(recordScore(storage, "Bea", 7)).toEqual([
      { name: "Ada", score: 7 },
      { name: "Bea", score: 7 },
    ]);
  });

  it("bereinigt den Namen vor dem Speichern", () => {
    const storage = createStorage();

    expect(recordScore(storage, "  Ada  ", 7)).toEqual([
      { name: "Ada", score: 7 },
    ]);
    expect(recordScore(storage, "   ", 3)).toEqual([
      { name: "Ada", score: 7 },
      { name: DEFAULT_PLAYER_NAME, score: 3 },
    ]);
  });

  it("nutzt bei Deutsch den deutschen Standardnamen", () => {
    const storage = createStorage();

    expect(recordScore(storage, "   ", 3, "de")).toEqual([
      { name: "Spieler", score: 3 },
    ]);
  });

  it("ignoriert Scores, die keine positive Ganzzahl sind", () => {
    const storage = createStorage({ "snake.scores": "[7]" });

    expect(recordScore(storage, "Ada", 0)).toEqual([
      { name: DEFAULT_PLAYER_NAME, score: 7 },
    ]);
    expect(recordScore(storage, "Ada", -1)).toEqual([
      { name: DEFAULT_PLAYER_NAME, score: 7 },
    ]);
    expect(recordScore(storage, "Ada", 2.5)).toEqual([
      { name: DEFAULT_PLAYER_NAME, score: 7 },
    ]);
    expect(storage.setItemCalls).toBe(0);
  });

  it("übernimmt den alten Highscore in die neue Liste", () => {
    const storage = createStorage({ "snake.highscore": "42" });

    expect(recordScore(storage, "Ada", 7)).toEqual([
      { name: DEFAULT_PLAYER_NAME, score: 42 },
      { name: "Ada", score: 7 },
    ]);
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

    expect(recordScore(storage, "Ada", 7)).toEqual([{ name: "Ada", score: 7 }]);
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
