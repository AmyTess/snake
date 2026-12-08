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
 * Small replacement for `localStorage`. `setItemCalls` makes it visible
 * whether a function actually wrote.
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
  it("returns an empty list when nothing is stored yet", () => {
    expect(loadScores(createStorage())).toEqual([]);
  });

  it("reads stored entries and sorts them descending", () => {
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

  it("keeps only the best five entries", () => {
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

  it("accepts an old list of plain scores", () => {
    const storage = createStorage({ "snake.scores": "[4,9,1]" });

    expect(loadScores(storage)).toEqual([
      { name: DEFAULT_PLAYER_NAME, score: 9 },
      { name: DEFAULT_PLAYER_NAME, score: 4 },
      { name: DEFAULT_PLAYER_NAME, score: 1 },
    ]);
  });

  it("ignores invalid entries", () => {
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

  it("trims names and replaces empty names", () => {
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

  it("accepts the old single high score as the first entry", () => {
    const storage = createStorage({ "snake.highscore": "42" });

    expect(loadScores(storage)).toEqual([
      { name: DEFAULT_PLAYER_NAME, score: 42 },
    ]);
  });

  it("prefers the new list over the old high score", () => {
    const storage = createStorage({
      "snake.scores": JSON.stringify([{ name: "Ada", score: 5 }]),
      "snake.highscore": "42",
    });

    expect(loadScores(storage)).toEqual([{ name: "Ada", score: 5 }]);
  });

  it("does not bring back an old high score after a reset", () => {
    const storage = createStorage({
      "snake.scores": "[]",
      "snake.highscore": "42",
    });

    expect(loadScores(storage)).toEqual([]);
  });

  it("falls back to the old high score on broken JSON", () => {
    const storage = createStorage({
      "snake.scores": "broken",
      "snake.highscore": "12",
    });

    expect(loadScores(storage)).toEqual([
      { name: DEFAULT_PLAYER_NAME, score: 12 },
    ]);
  });

  it("returns an empty list when getItem throws", () => {
    const storage: HighscoreStorage = {
      getItem(): string | null {
        throw new Error("Storage locked");
      },
      setItem(): void {},
    };

    expect(loadScores(storage)).toEqual([]);
  });
});

describe("loadHighscore", () => {
  it("returns 0 when no value is stored yet", () => {
    expect(loadHighscore(createStorage())).toBe(0);
  });

  it("reads the best entry in the list", () => {
    const storage = createStorage({
      "snake.scores": JSON.stringify([
        { name: "Ada", score: 3 },
        { name: "Bea", score: 9 },
        { name: "Cem", score: 5 },
      ]),
    });

    expect(loadHighscore(storage)).toBe(9);
  });

  it("reads a single high score from earlier versions", () => {
    expect(loadHighscore(createStorage({ "snake.highscore": "42" }))).toBe(42);
    expect(loadHighscore(createStorage({ "snake.highscore": "0" }))).toBe(0);
  });

  it.each(["abc", "", "3.7", "-5", "Infinity"])(
    "returns 0 for the broken value %j",
    (raw) => {
      expect(loadHighscore(createStorage({ "snake.highscore": raw }))).toBe(0);
    },
  );

  it("returns 0 when getItem throws", () => {
    const storage: HighscoreStorage = {
      getItem(): string | null {
        throw new Error("Storage locked");
      },
      setItem(): void {},
    };

    expect(loadHighscore(storage)).toBe(0);
  });
});

describe("qualifiesForScores", () => {
  it("accepts a score while the list is not full", () => {
    expect(qualifiesForScores(createStorage(), 1)).toBe(true);
  });

  it("ignores scores that are not positive integers", () => {
    expect(qualifiesForScores(createStorage(), 0)).toBe(false);
    expect(qualifiesForScores(createStorage(), -1)).toBe(false);
    expect(qualifiesForScores(createStorage(), 2.5)).toBe(false);
  });

  it("accepts a higher score into a full list", () => {
    const storage = createStorage({
      "snake.scores": "[9,7,5,3,1]",
    });

    expect(qualifiesForScores(storage, 2)).toBe(true);
  });

  it("rejects a score in the last place", () => {
    const storage = createStorage({
      "snake.scores": "[9,7,5,3,1]",
    });

    expect(qualifiesForScores(storage, 1)).toBe(false);
  });

  it("rejects a score below the full list", () => {
    const storage = createStorage({
      "snake.scores": "[9,7,5,3,1]",
    });

    expect(qualifiesForScores(storage, 0)).toBe(false);
  });
});

describe("recordScore", () => {
  it("stores the first score with a name and returns the list", () => {
    const storage = createStorage();

    expect(recordScore(storage, "Ada", 7)).toEqual([{ name: "Ada", score: 7 }]);
    expect(storage.values.get("snake.scores")).toBe(
      JSON.stringify([{ name: "Ada", score: 7 }]),
    );
    expect(storage.values.get("snake.highscore")).toBe("7");
    expect(loadScores(storage)).toEqual([{ name: "Ada", score: 7 }]);
    expect(storage.setItemCalls).toBe(2);
  });

  it("inserts new scores and keeps only the best five", () => {
    const storage = createStorage({ "snake.scores": "[9,5,3,2,1]" });

    expect(recordScore(storage, "Ada", 7).map((entry) => entry.score)).toEqual([
      9, 7, 5, 3, 2,
    ]);
  });

  it("keeps equal scores as separate entries", () => {
    const storage = createStorage({
      "snake.scores": JSON.stringify([{ name: "Ada", score: 7 }]),
    });

    expect(recordScore(storage, "Bea", 7)).toEqual([
      { name: "Ada", score: 7 },
      { name: "Bea", score: 7 },
    ]);
  });

  it("trims the name before saving", () => {
    const storage = createStorage();

    expect(recordScore(storage, "  Ada  ", 7)).toEqual([
      { name: "Ada", score: 7 },
    ]);
    expect(recordScore(storage, "   ", 3)).toEqual([
      { name: "Ada", score: 7 },
      { name: DEFAULT_PLAYER_NAME, score: 3 },
    ]);
  });

  it("uses the German default name for German", () => {
    const storage = createStorage();

    expect(recordScore(storage, "   ", 3, "de")).toEqual([
      { name: "Spieler", score: 3 },
    ]);
  });

  it("ignores scores that are not positive integers", () => {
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

  it("migrates the old high score into the new list", () => {
    const storage = createStorage({ "snake.highscore": "42" });

    expect(recordScore(storage, "Ada", 7)).toEqual([
      { name: DEFAULT_PLAYER_NAME, score: 42 },
      { name: "Ada", score: 7 },
    ]);
  });

  it("returns the new list even when setItem throws", () => {
    const storage: HighscoreStorage = {
      getItem(): string | null {
        return null;
      },
      setItem(): void {
        throw new Error("Storage locked");
      },
    };

    expect(recordScore(storage, "Ada", 7)).toEqual([{ name: "Ada", score: 7 }]);
  });
});

describe("resetHighscore", () => {
  it("clears the leaderboard and the old high score", () => {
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

  it("does not throw when setItem throws", () => {
    const storage: HighscoreStorage = {
      getItem(): string | null {
        return "42";
      },
      setItem(): void {
        throw new Error("Storage locked");
      },
    };

    expect(() => resetHighscore(storage)).not.toThrow();
  });
});
