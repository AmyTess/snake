import { describe, expect, it } from "vitest";
import {
  DEFAULT_INITIAL_LENGTH,
  MAX_PENDING_DIRECTIONS,
  TIME_ATTACK_DURATION_MS,
} from "../src/config";
import {
  advancePlayTime,
  advanceTime,
  createGame,
  hitsSnake,
  hitsWall,
  movePoint,
  spawnFood,
  startPauseOrRestart,
  step,
  turn,
} from "../src/game/state";
import type { Direction, GameState, Point } from "../src/game/types";

/** Deterministischer RNG: wählt immer die erste freie Zelle. */
const firstFree = () => 0;

function playing(overrides: Partial<GameState> = {}): GameState {
  return {
    ...createGame(20, 20, 3, firstFree),
    status: "playing",
    ...overrides,
  };
}

describe("createGame", () => {
  it("legt eine Schlange der Startlänge in der Mitte an", () => {
    const state = createGame(20, 20, 3, firstFree);

    expect(state.width).toBe(20);
    expect(state.height).toBe(20);
    expect(state.snake).toEqual([
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ]);
    expect(state.direction).toBe("right");
    expect(state.pendingDirections).toEqual([]);
    expect(state.status).toBe("ready");
    expect(state.score).toBe(0);
    expect(state.foodEaten).toBe(0);
    expect(state.elapsedPlayMs).toBe(0);
    expect(state.food).toEqual({ x: 0, y: 0 });
    expect(state.mode).toBe("classic");
    expect(state.timeRemainingMs).toBeNull();
    expect(state.gameOverReason).toBeNull();
  });

  it("initialisiert den Zeitmodus mit vollem Countdown", () => {
    const state = createGame(20, 20, 3, firstFree, "time_attack");

    expect(state.mode).toBe("time_attack");
    expect(state.timeRemainingMs).toBe(TIME_ATTACK_DURATION_MS);
    expect(state.timeAttackDurationMs).toBe(TIME_ATTACK_DURATION_MS);
    expect(state.gameOverReason).toBeNull();
  });

  it("uses a selected time attack duration for the initial countdown", () => {
    const state = createGame(20, 20, 3, firstFree, "time_attack", 120_000);

    expect(state.timeRemainingMs).toBe(120_000);
    expect(state.timeAttackDurationMs).toBe(120_000);
  });

  it("lässt nicht zeitbasierte Modi ohne Countdown", () => {
    for (const mode of ["classic", "endless"] as const) {
      const state = createGame(20, 20, 3, firstFree, mode);

      expect(state.mode).toBe(mode);
      expect(state.timeRemainingMs).toBeNull();
    }
  });

  it("platziert Futter nie auf der Schlange", () => {
    const state = createGame(20, 20, 3, firstFree);

    expect(state.food).not.toBeNull();
    if (state.food) {
      expect(hitsSnake(state.food, state.snake)).toBe(false);
    }
  });

  it("respektiert eine abweichende Startlänge", () => {
    expect(createGame(20, 20, 5, firstFree).snake).toHaveLength(5);
  });

  it("wirft RangeError, wenn width kleiner als initialLength + 1 ist", () => {
    expect(() => createGame(3, 3, 3, firstFree)).toThrow(RangeError);
    expect(() => createGame(3, 3, 3, firstFree)).toThrow(
      /initialLength \+ 1/,
    );
  });

  it("wirft RangeError bei initialLength < 1", () => {
    expect(() => createGame(20, 20, 0, firstFree)).toThrow(RangeError);
  });

  it("wirft RangeError bei nicht-ganzzahligen Maßen", () => {
    expect(() => createGame(20.5, 20, 3, firstFree)).toThrow(RangeError);
    expect(() => createGame(20, 20.5, 3, firstFree)).toThrow(RangeError);
    expect(() => createGame(20, 20, 2.5, firstFree)).toThrow(RangeError);
  });

  it("wirft RangeError bei width oder height < 1", () => {
    expect(() => createGame(0, 20, 1, firstFree)).toThrow(RangeError);
    expect(() => createGame(20, 0, 1, firstFree)).toThrow(RangeError);
    expect(() => createGame(-1, 20, 1, firstFree)).toThrow(RangeError);
  });

  it("platziert alle Segmente im Board und lässt Platz nach rechts", () => {
    const state = createGame(4, 4, 3, firstFree);

    for (const segment of state.snake) {
      expect(segment.x).toBeGreaterThanOrEqual(0);
      expect(segment.x).toBeLessThan(state.width);
      expect(segment.y).toBeGreaterThanOrEqual(0);
      expect(segment.y).toBeLessThan(state.height);
    }

    const head = state.snake[0];
    expect(head).toBeDefined();
    if (head) {
      expect(head.x).toBeLessThan(state.width - 1);
    }
  });

  it("startet auf kleinen Boards nicht direkt in die Wand", () => {
    const state = createGame(2, 2, 1, firstFree);

    expect(step({ ...state, status: "playing" }, firstFree).status).toBe(
      "playing",
    );
  });

  it("wirft RangeError für den alten Repro mit zu kurzem Board", () => {
    expect(() => createGame(2, 2, 3, () => 0.9)).toThrow(RangeError);
  });
});

describe("advanceTime", () => {
  function timed(overrides: Partial<GameState> = {}): GameState {
    return {
      ...createGame(20, 20, 3, firstFree, "time_attack"),
      status: "playing",
      ...overrides,
    };
  }

  it("reduziert im Zeitmodus die verbleibende Zeit", () => {
    const state = timed({ timeRemainingMs: 5_000 });

    const next = advanceTime(state, 1_200);

    expect(next.timeRemainingMs).toBe(3_800);
    expect(next.status).toBe("playing");
    expect(next.gameOverReason).toBeNull();
  });

  it("klemmt bei 0 und beendet das Spiel wegen Zeitablauf", () => {
    const state = timed({ timeRemainingMs: 1_000 });

    const next = advanceTime(state, 2_500);

    expect(next.timeRemainingMs).toBe(0);
    expect(next.status).toBe("gameover");
    expect(next.gameOverReason).toBe("time");
  });

  it("ignoriert elapsedMs von 0 oder negativ und verändert nichts", () => {
    const state = timed({ timeRemainingMs: 5_000 });

    const afterZero = advanceTime(state, 0);
    const afterNegative = advanceTime(state, -250);

    expect(afterZero).toBe(state);
    expect(afterNegative).toBe(state);
    expect(state.timeRemainingMs).toBe(5_000);
    expect(state.status).toBe("playing");
    expect(state.gameOverReason).toBeNull();
  });

  it.each(["ready", "paused", "gameover", "won"] as const)(
    "lässt die Zeit im Status %s unverändert",
    (status) => {
      const state = timed({ status, timeRemainingMs: 5_000 });

      expect(advanceTime(state, 1_000)).toBe(state);
    },
  );

  it.each(["classic", "endless"] as const)(
    "ignoriert den %s-Modus ohne Countdown",
    (mode) => {
      const state: GameState = {
        ...createGame(20, 20, 3, firstFree, mode),
        status: "playing",
      };

      expect(advanceTime(state, 1_000)).toBe(state);
    },
  );

  it("verändert den Ausgangszustand nicht", () => {
    const state = timed({ timeRemainingMs: 5_000 });

    advanceTime(state, 1_200);

    expect(state.timeRemainingMs).toBe(5_000);
    expect(state.status).toBe("playing");
    expect(state.gameOverReason).toBeNull();
  });
});

describe("advancePlayTime", () => {
  it("adds elapsed time while the game is playing", () => {
    const state = playing({ elapsedPlayMs: 1_000 });

    const next = advancePlayTime(state, 500);

    expect(next.elapsedPlayMs).toBe(1_500);
    expect(next.status).toBe("playing");
  });

  it("ignores elapsedMs of 0 or negative and changes nothing", () => {
    const state = playing({ elapsedPlayMs: 1_000 });

    expect(advancePlayTime(state, 0)).toBe(state);
    expect(advancePlayTime(state, -250)).toBe(state);
    expect(state.elapsedPlayMs).toBe(1_000);
  });

  it.each(["ready", "paused", "gameover", "won"] as const)(
    "keeps the play time in the status %s unchanged",
    (status) => {
      const state = playing({ status, elapsedPlayMs: 1_000 });

      expect(advancePlayTime(state, 500)).toBe(state);
    },
  );

  it("does not change the input state", () => {
    const state = playing({ elapsedPlayMs: 1_000 });

    advancePlayTime(state, 500);

    expect(state.elapsedPlayMs).toBe(1_000);
    expect(state.status).toBe("playing");
  });
});

describe("spawnFood", () => {
  it("wählt bei RNG 0 die erste freie Zelle", () => {
    const snake = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ];

    expect(spawnFood(snake, 3, 2, firstFree)).toEqual({ x: 2, y: 0 });
  });

  it("wählt bei RNG nahe 1 die letzte freie Zelle", () => {
    const snake = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ];

    expect(spawnFood(snake, 3, 2, () => 0.999)).toEqual({ x: 2, y: 1 });
  });

  it("liefert null, wenn das Board voll ist", () => {
    const snake = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ];

    expect(spawnFood(snake, 2, 2, firstFree)).toBeNull();
  });

  it("wirft RangeError bei RNG außerhalb [0, 1)", () => {
    const snake = [{ x: 0, y: 0 }];

    for (const value of [-0.1, 1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => spawnFood(snake, 3, 2, () => value)).toThrow(RangeError);
    }
  });

  it("akzeptiert RNG-Werte knapp unter 1", () => {
    const snake = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ];

    expect(spawnFood(snake, 3, 2, () => 0.999)).toEqual({ x: 2, y: 1 });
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

describe("Wandkollisionen in alle Richtungen", () => {
  it.each<{ direction: Direction; snake: Point[] }>([
    {
      direction: "right",
      snake: [
        { x: 19, y: 10 },
        { x: 18, y: 10 },
        { x: 17, y: 10 },
      ],
    },
    {
      direction: "left",
      snake: [
        { x: 0, y: 10 },
        { x: 1, y: 10 },
        { x: 2, y: 10 },
      ],
    },
    {
      direction: "up",
      snake: [
        { x: 10, y: 0 },
        { x: 10, y: 1 },
        { x: 10, y: 2 },
      ],
    },
    {
      direction: "down",
      snake: [
        { x: 10, y: 19 },
        { x: 10, y: 18 },
        { x: 10, y: 17 },
      ],
    },
  ])("endet bei $direction an der Wand mit gameover", ({ direction, snake }) => {
    const state = playing({ direction, snake });

    const next = step(state);

    expect(next.status).toBe("gameover");
    expect(next.snake).toEqual(state.snake);
  });
});

describe("step ohne Fressen", () => {
  it("bewegt die Schlange und behält die Länge", () => {
    const next = step(playing());

    expect(next.snake).toEqual([
      { x: 11, y: 10 },
      { x: 10, y: 10 },
      { x: 9, y: 10 },
    ]);
    expect(next.status).toBe("playing");
    expect(next.score).toBe(0);
    expect(next.foodEaten).toBe(0);
  });

  it("verändert den Ausgangszustand nicht", () => {
    const state = playing();
    step(state);

    expect(state.snake[0]).toEqual({ x: 10, y: 10 });
  });

  it("tut nichts, solange das Spiel nicht läuft", () => {
    const ready = createGame(20, 20, 3, firstFree);
    expect(step(ready)).toBe(ready);

    const over = playing({ status: "gameover" });
    expect(step(over)).toBe(over);
  });

  it("beendet das Spiel an der Wand", () => {
    const state = playing({
      score: 7,
      snake: [
        { x: 19, y: 10 },
        { x: 18, y: 10 },
        { x: 17, y: 10 },
      ],
    });

    const next = step(state);

    expect(next.status).toBe("gameover");
    expect(next.gameOverReason).toBe("collision");
    expect(next.snake).toEqual(state.snake);
    expect(next.score).toBe(7);
    expect(next.food).toEqual(state.food);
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

describe("step mit Futter", () => {
  function eating(): GameState {
    return playing({
      snake: [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 },
      ],
      food: { x: 11, y: 10 },
    });
  }

  it("verlängert die Schlange, ohne den Schwanz zu entfernen", () => {
    const next = step(eating(), firstFree);

    expect(next.snake).toEqual([
      { x: 11, y: 10 },
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ]);
  });

  it("erhöht den Score und spawnt neues Futter", () => {
    const next = step(eating(), firstFree);

    expect(next.score).toBe(1);
    expect(next.status).toBe("playing");
    expect(next.food).toEqual({ x: 0, y: 0 });
  });

  it("erhöht foodEaten nur beim Fressen", () => {
    const eaten = step(eating(), firstFree);
    const moved = step(playing({ foodEaten: 4 }), firstFree);

    expect(eaten.foodEaten).toBe(1);
    expect(moved.foodEaten).toBe(4);
  });

  it("platziert neues Futter nie auf der Schlange", () => {
    for (const value of [0, 0.25, 0.5, 0.75, 0.99]) {
      const next = step(eating(), () => value);

      expect(next.food).not.toBeNull();
      if (next.food) {
        expect(hitsSnake(next.food, next.snake)).toBe(false);
      }
    }
  });

  it("gewinnt, wenn die Schlange das ganze Board füllt", () => {
    const state: GameState = {
      width: 2,
      height: 1,
      snake: [{ x: 1, y: 0 }],
      direction: "left",
      pendingDirections: [],
      status: "playing",
      score: 0,
      foodEaten: 0,
      elapsedPlayMs: 0,
      food: { x: 0, y: 0 },
      mode: "classic",
      timeRemainingMs: null,
      timeAttackDurationMs: null,
      gameOverReason: null,
    };

    const next = step(state, firstFree);

    expect(next.status).toBe("won");
    expect(next.food).toBeNull();
    expect(next.score).toBe(1);
    expect(next.foodEaten).toBe(1);
    expect(next.snake).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ]);
  });

  it("gewinnt, wenn Futter auf der letzten freien Zelle liegt", () => {
    const state: GameState = {
      width: 2,
      height: 2,
      snake: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
      ],
      direction: "down",
      pendingDirections: [],
      status: "playing",
      score: 0,
      foodEaten: 0,
      elapsedPlayMs: 0,
      food: { x: 0, y: 1 },
      mode: "classic",
      timeRemainingMs: null,
      timeAttackDurationMs: null,
      gameOverReason: null,
    };

    const next = step(state, firstFree);

    expect(next.status).toBe("won");
    expect(next.food).toBeNull();
    expect(next.score).toBe(1);
    expect(next.foodEaten).toBe(1);
    expect(next.snake).toHaveLength(4);
  });
});

describe("step mit Zeitbonus", () => {
  function eatingTimed(
    timeRemainingMs: number,
    timeAttackDurationMs: number = TIME_ATTACK_DURATION_MS,
  ): GameState {
    return playing({
      mode: "time_attack",
      timeRemainingMs,
      timeAttackDurationMs,
      snake: [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 },
      ],
      food: { x: 11, y: 10 },
    });
  }

  it("gibt im Zeitmodus beim Fressen 3 Sekunden Bonus und einen Punkt", () => {
    const next = step(eatingTimed(30_000), firstFree);

    expect(next.score).toBe(1);
    expect(next.timeRemainingMs).toBe(33_000);
  });

  it("nutzt im Zeitangriff die gewählte Startdauer", () => {
    const next = step(eatingTimed(59_000, 90_000), firstFree);

    expect(next.timeRemainingMs).toBe(62_000);
  });

  it("begrenzt den Bonus auf die maximale Zeitangriffsdauer", () => {
    const next = step(eatingTimed(89_000), firstFree);

    expect(next.timeRemainingMs).toBe(TIME_ATTACK_DURATION_MS);
  });

  it("caps the bonus at the selected time attack duration", () => {
    const next = step(eatingTimed(119_000, 120_000), firstFree);

    expect(next.timeRemainingMs).toBe(120_000);
  });

  it("gibt ohne Fressen keinen Bonus", () => {
    const state = playing({
      mode: "time_attack",
      timeRemainingMs: 30_000,
    });

    const next = step(state);

    expect(next.timeRemainingMs).toBe(30_000);
  });

  it.each(["classic", "endless"] as const)(
    "lässt den %s-Modus ohne Countdown unverändert",
    (mode) => {
      const state = playing({
        mode,
        timeRemainingMs: null,
        snake: [
          { x: 10, y: 10 },
          { x: 9, y: 10 },
          { x: 8, y: 10 },
        ],
        food: { x: 11, y: 10 },
      });

      const next = step(state, firstFree);

      expect(next.timeRemainingMs).toBeNull();
      expect(next.score).toBe(1);
    },
  );

  it("verändert den Ausgangszustand nicht", () => {
    const state = eatingTimed(30_000);

    step(state, firstFree);

    expect(state.timeRemainingMs).toBe(30_000);
    expect(state.score).toBe(0);
  });
});

describe("turn", () => {
  it("ignoriert die Gegenrichtung der aktuellen Richtung", () => {
    const state = playing();

    expect(turn(state, "left")).toBe(state);
  });

  it("ignoriert einen sofortigen Richtungswechsel und bewegt sich weiter", () => {
    const state = playing();
    const turned = turn(state, "left");

    expect(turned).toBe(state);

    const next = step(turned);

    expect(next.status).toBe("playing");
    expect(next.direction).toBe("right");
    expect(next.snake[0]).toEqual({ x: 11, y: 10 });
  });

  it("ignoriert eine doppelte Richtung", () => {
    const state = playing();

    expect(turn(state, "right")).toBe(state);
  });

  it("ignoriert die Gegenrichtung der zuletzt geplanten Richtung", () => {
    const state = turn(playing(), "up");

    expect(turn(state, "down")).toBe(state);
  });

  it("plant zwei schnelle Eingaben in ihrer Reihenfolge", () => {
    const state = turn(turn(playing(), "up"), "left");

    expect(state.pendingDirections).toEqual(["up", "left"]);
  });

  it("nimmt höchstens zwei geplante Richtungen auf", () => {
    const state = turn(turn(turn(playing(), "up"), "left"), "up");

    expect(state.pendingDirections).toEqual(["up", "left"]);
    expect(state.pendingDirections).toHaveLength(MAX_PENDING_DIRECTIONS);
  });

  it.each(["ready", "paused", "gameover", "won"] as const)(
    "ignoriert Eingaben im Status %s",
    (status) => {
      const state = playing({ status });

      expect(turn(state, "up")).toBe(state);
    },
  );

  it("verändert den Ausgangszustand und seine Queue nicht", () => {
    const state = playing();

    const next = turn(state, "up");

    expect(state.pendingDirections).toEqual([]);
    expect(next).not.toBe(state);
    expect(next.pendingDirections).toEqual(["up"]);
  });
});

describe("step mit Richtungs-Queue", () => {
  it("verbraucht pro Tick genau eine geplante Richtung", () => {
    const planned = turn(turn(playing(), "up"), "left");

    const first = step(planned);

    expect(first.direction).toBe("up");
    expect(first.pendingDirections).toEqual(["left"]);
    expect(first.snake[0]).toEqual({ x: 10, y: 9 });

    const second = step(first);

    expect(second.direction).toBe("left");
    expect(second.pendingDirections).toEqual([]);
    expect(second.snake[0]).toEqual({ x: 9, y: 9 });
  });

  it("tut nichts, solange das Spiel pausiert ist", () => {
    const paused = playing({ status: "paused" });

    expect(step(paused)).toBe(paused);
  });

  it("behält die ausgeführte Richtung bei einer Kollision", () => {
    const state = playing({
      snake: [
        { x: 10, y: 0 },
        { x: 9, y: 0 },
        { x: 8, y: 0 },
      ],
      pendingDirections: ["up"],
    });

    const next = step(state);

    expect(next.status).toBe("gameover");
    expect(next.direction).toBe("up");
    expect(next.pendingDirections).toEqual([]);
    expect(next.snake).toEqual(state.snake);
    expect(next.score).toBe(state.score);
  });
});

describe("startPauseOrRestart", () => {
  it("startet ein bereites Spiel, ohne Snake, Futter oder Score zu ändern", () => {
    const ready = createGame(20, 20, 3, firstFree);

    const next = startPauseOrRestart(ready);

    expect(next.status).toBe("playing");
    expect(next.snake).toEqual(ready.snake);
    expect(next.food).toEqual(ready.food);
    expect(next.score).toBe(ready.score);
    expect(next.pendingDirections).toEqual(ready.pendingDirections);
  });

  it("pausiert ein laufendes Spiel", () => {
    const state = playing();

    const next = startPauseOrRestart(state);

    expect(next.status).toBe("paused");
    expect(next).not.toBe(state);
  });

  it("verändert beim Pausieren den Ausgangszustand nicht", () => {
    const state = playing();
    const snakeBefore = state.snake.map((segment) => ({ ...segment }));

    startPauseOrRestart(state);

    expect(state.status).toBe("playing");
    expect(state.score).toBe(0);
    expect(state.snake).toEqual(snakeBefore);
    expect(state.food).toEqual({ x: 0, y: 0 });
    expect(state.pendingDirections).toEqual([]);
  });

  it("setzt ein pausiertes Spiel samt Queue fort", () => {
    const paused = playing({
      status: "paused",
      pendingDirections: ["up"],
    });

    const next = startPauseOrRestart(paused);

    expect(next.status).toBe("playing");
    expect(next.pendingDirections).toEqual(["up"]);
  });

  it("startet nach gameover eine frische Runde", () => {
    const over = playing({
      status: "gameover",
      score: 7,
      foodEaten: 7,
      elapsedPlayMs: 42_000,
      food: { x: 5, y: 5 },
    });

    const next = startPauseOrRestart(over, () => 0.999);

    expect(next.status).toBe("ready");
    expect(next.score).toBe(0);
    expect(next.foodEaten).toBe(0);
    expect(next.elapsedPlayMs).toBe(0);
    expect(next.snake).toHaveLength(DEFAULT_INITIAL_LENGTH);
    expect(next.width).toBe(over.width);
    expect(next.height).toBe(over.height);
    expect(next.food).toEqual({ x: 19, y: 19 });
  });

  it("startet eine frische Zeitrunde mit vollem Countdown", () => {
    const over = playing({
      status: "gameover",
      mode: "time_attack",
      timeRemainingMs: 0,
      timeAttackDurationMs: 90_000,
      gameOverReason: "time",
    });

    const next = startPauseOrRestart(over, firstFree);

    expect(next.status).toBe("ready");
    expect(next.mode).toBe("time_attack");
    expect(next.timeRemainingMs).toBe(90_000);
    expect(next.timeAttackDurationMs).toBe(90_000);
    expect(next.gameOverReason).toBeNull();
  });

  it("startet nach won eine frische Runde", () => {
    const won = playing({
      status: "won",
      score: 3,
      food: null,
    });

    const next = startPauseOrRestart(won, firstFree);

    expect(next.status).toBe("ready");
    expect(next.score).toBe(0);
    expect(next.snake).toHaveLength(DEFAULT_INITIAL_LENGTH);
    expect(next.food).not.toBeNull();
  });

  it("startet auf einem schmalen Board mit passender Startlänge neu", () => {
    const state = createGame(3, 3, 2, firstFree);

    const next = startPauseOrRestart({ ...state, status: "gameover" }, firstFree);

    expect(next.status).toBe("ready");
    expect(next.snake).toHaveLength(2);
  });

  it("startet auf einem minimalen Board mit Länge 1 neu", () => {
    const state = createGame(2, 1, 1, firstFree);

    const next = startPauseOrRestart({ ...state, status: "won" }, firstFree);

    expect(next.status).toBe("ready");
    expect(next.snake).toHaveLength(1);
  });

  it("verwendet den injizierten RNG beim Neustart", () => {
    const over = playing({ status: "gameover" });

    const firstFreeNext = startPauseOrRestart(over, firstFree);
    const lastFreeNext = startPauseOrRestart(over, () => 0.999);

    expect(firstFreeNext.food).toEqual({ x: 0, y: 0 });
    expect(lastFreeNext.food).toEqual({ x: 19, y: 19 });
  });

  it("verändert den Ausgangszustand nicht", () => {
    const over = playing({
      status: "gameover",
      score: 4,
      food: { x: 5, y: 5 },
    });
    const snakeBefore = over.snake.map((segment) => ({ ...segment }));

    startPauseOrRestart(over, firstFree);

    expect(over.status).toBe("gameover");
    expect(over.score).toBe(4);
    expect(over.food).toEqual({ x: 5, y: 5 });
    expect(over.snake).toEqual(snakeBefore);
    expect(over.pendingDirections).toEqual([]);
  });
});
