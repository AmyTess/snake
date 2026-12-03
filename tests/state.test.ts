import { describe, expect, it } from "vitest";
import {
  createGame,
  hitsSnake,
  hitsWall,
  movePoint,
  step,
} from "../src/game/state";
import type { GameState } from "../src/game/types";

function playing(overrides: Partial<GameState> = {}): GameState {
  return {
    ...createGame(20, 20),
    status: "playing",
    ...overrides,
  };
}

describe("createGame", () => {
  it("legt eine Schlange der Startlänge in der Mitte an", () => {
    const state = createGame(20, 20);

    expect(state.width).toBe(20);
    expect(state.height).toBe(20);
    expect(state.snake).toEqual([
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ]);
    expect(state.direction).toBe("right");
    expect(state.status).toBe("ready");
    expect(state.score).toBe(0);
  });

  it("respektiert eine abweichende Startlänge", () => {
    expect(createGame(20, 20, 5).snake).toHaveLength(5);
  });
});

describe("movePoint", () => {
  it("verschiebt einen Punkt in die angegebene Richtung", () => {
    expect(movePoint({ x: 3, y: 4 }, "up")).toEqual({ x: 3, y: 3 });
    expect(movePoint({ x: 3, y: 4 }, "down")).toEqual({ x: 3, y: 5 });
    expect(movePoint({ x: 3, y: 4 }, "left")).toEqual({ x: 2, y: 4 });
    expect(movePoint({ x: 3, y: 4 }, "right")).toEqual({ x: 4, y: 4 });
  });
});

describe("Kollisionen", () => {
  it("erkennt Wände an allen vier Rändern", () => {
    expect(hitsWall({ x: -1, y: 0 }, 20, 20)).toBe(true);
    expect(hitsWall({ x: 0, y: -1 }, 20, 20)).toBe(true);
    expect(hitsWall({ x: 20, y: 0 }, 20, 20)).toBe(true);
    expect(hitsWall({ x: 0, y: 20 }, 20, 20)).toBe(true);
    expect(hitsWall({ x: 0, y: 0 }, 20, 20)).toBe(false);
  });

  it("erkennt eine Kollision mit dem eigenen Körper", () => {
    const body = [
      { x: 5, y: 5 },
      { x: 6, y: 5 },
    ];

    expect(hitsSnake({ x: 6, y: 5 }, body)).toBe(true);
    expect(hitsSnake({ x: 7, y: 5 }, body)).toBe(false);
  });
});

describe("step", () => {
  it("bewegt die Schlange und behält die Länge", () => {
    const next = step(playing());

    expect(next.snake).toEqual([
      { x: 11, y: 10 },
      { x: 10, y: 10 },
      { x: 9, y: 10 },
    ]);
    expect(next.status).toBe("playing");
  });

  it("verändert den Ausgangszustand nicht", () => {
    const state = playing();
    step(state);

    expect(state.snake[0]).toEqual({ x: 10, y: 10 });
  });

  it("tut nichts, solange das Spiel nicht läuft", () => {
    const ready = createGame(20, 20);
    expect(step(ready)).toBe(ready);

    const over = playing({ status: "gameover" });
    expect(step(over)).toBe(over);
  });

  it("beendet das Spiel an der Wand", () => {
    const state = playing({
      snake: [
        { x: 19, y: 10 },
        { x: 18, y: 10 },
        { x: 17, y: 10 },
      ],
    });

    const next = step(state);

    expect(next.status).toBe("gameover");
    expect(next.snake).toEqual(state.snake);
  });

  it("beendet das Spiel bei Kollision mit dem Körper", () => {
    const state = playing({
      snake: [
        { x: 5, y: 5 },
        { x: 6, y: 5 },
        { x: 6, y: 6 },
        { x: 5, y: 6 },
        { x: 4, y: 6 },
      ],
    });

    expect(step(state).status).toBe("gameover");
  });

  it("erlaubt den Zug in die alte Schwanzzelle", () => {
    const state = playing({
      snake: [
        { x: 5, y: 5 },
        { x: 5, y: 6 },
        { x: 6, y: 6 },
        { x: 6, y: 5 },
      ],
    });

    const next = step(state);

    expect(next.status).toBe("playing");
    expect(next.snake[0]).toEqual({ x: 6, y: 5 });
  });
});
