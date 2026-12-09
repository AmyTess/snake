import { describe, expect, it } from "vitest";
import {
  DEFAULT_INITIAL_LENGTH,
  MAX_PENDING_DIRECTIONS,
  START_COUNTDOWN_MS,
  TIME_ATTACK_DURATION_MS,
} from "../src/config";
import {
  advanceCountdown,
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

/** Deterministic RNG: always picks the first free cell. */
const firstFree = () => 0;

function playing(overrides: Partial<GameState> = {}): GameState {
  return {
    ...createGame(20, 20, 3, firstFree),
    status: "playing",
    ...overrides,
  };
}

describe("createGame", () => {
  it("places a snake of the initial length in the middle", () => {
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
    expect(state.countdownRemainingMs).toBeNull();
    expect(state.score).toBe(0);
    expect(state.foodEaten).toBe(0);
    expect(state.elapsedPlayMs).toBe(0);
    expect(state.food).toEqual({ x: 0, y: 0 });
    expect(state.mode).toBe("classic");
    expect(state.timeRemainingMs).toBeNull();
    expect(state.gameOverReason).toBeNull();
  });

  it("initializes time mode with a full countdown", () => {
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

  it("leaves non-time-based modes without a countdown", () => {
    for (const mode of ["classic", "endless"] as const) {
      const state = createGame(20, 20, 3, firstFree, mode);

      expect(state.mode).toBe(mode);
      expect(state.timeRemainingMs).toBeNull();
    }
  });

  it("never places food on the snake", () => {
    const state = createGame(20, 20, 3, firstFree);

    expect(state.food).not.toBeNull();
    if (state.food) {
      expect(hitsSnake(state.food, state.snake)).toBe(false);
    }
  });

  it("respects a different initial length", () => {
    expect(createGame(20, 20, 5, firstFree).snake).toHaveLength(5);
  });

  it("throws RangeError when width is less than initialLength + 1", () => {
    expect(() => createGame(3, 3, 3, firstFree)).toThrow(RangeError);
    expect(() => createGame(3, 3, 3, firstFree)).toThrow(
      /initialLength \+ 1/,
    );
  });

  it("throws RangeError for initialLength < 1", () => {
    expect(() => createGame(20, 20, 0, firstFree)).toThrow(RangeError);
  });

  it("throws RangeError for non-integer dimensions", () => {
    expect(() => createGame(20.5, 20, 3, firstFree)).toThrow(RangeError);
    expect(() => createGame(20, 20.5, 3, firstFree)).toThrow(RangeError);
    expect(() => createGame(20, 20, 2.5, firstFree)).toThrow(RangeError);
  });

  it("throws RangeError for width or height < 1", () => {
    expect(() => createGame(0, 20, 1, firstFree)).toThrow(RangeError);
    expect(() => createGame(20, 0, 1, firstFree)).toThrow(RangeError);
    expect(() => createGame(-1, 20, 1, firstFree)).toThrow(RangeError);
  });

  it("places all segments on the board and leaves room to the right", () => {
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

  it("does not start straight into the wall on small boards", () => {
    const state = createGame(2, 2, 1, firstFree);

    expect(step({ ...state, status: "playing" }, firstFree).status).toBe(
      "playing",
    );
  });

  it("throws RangeError for the old repro with a too-short board", () => {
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

  it("reduces the remaining time in time mode", () => {
    const state = timed({ timeRemainingMs: 5_000 });

    const next = advanceTime(state, 1_200);

    expect(next.timeRemainingMs).toBe(3_800);
    expect(next.status).toBe("playing");
    expect(next.gameOverReason).toBeNull();
  });

  it("clamps at 0 and ends the game due to time running out", () => {
    const state = timed({ timeRemainingMs: 1_000 });

    const next = advanceTime(state, 2_500);

    expect(next.timeRemainingMs).toBe(0);
    expect(next.status).toBe("gameover");
    expect(next.gameOverReason).toBe("time");
  });

  it("ignores elapsedMs of 0 or negative and changes nothing", () => {
    const state = timed({ timeRemainingMs: 5_000 });

    const afterZero = advanceTime(state, 0);
    const afterNegative = advanceTime(state, -250);

    expect(afterZero).toBe(state);
    expect(afterNegative).toBe(state);
    expect(state.timeRemainingMs).toBe(5_000);
    expect(state.status).toBe("playing");
    expect(state.gameOverReason).toBeNull();
  });

  it.each(["ready", "countdown", "paused", "gameover", "won"] as const)(
    "keeps the time unchanged in status %s",
    (status) => {
      const state = timed({ status, timeRemainingMs: 5_000 });

      expect(advanceTime(state, 1_000)).toBe(state);
    },
  );

  it.each(["classic", "endless"] as const)(
    "ignores the %s mode without a countdown",
    (mode) => {
      const state: GameState = {
        ...createGame(20, 20, 3, firstFree, mode),
        status: "playing",
      };

      expect(advanceTime(state, 1_000)).toBe(state);
    },
  );

  it("does not change the input state", () => {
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

  it.each(["ready", "countdown", "paused", "gameover", "won"] as const)(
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

describe("advanceCountdown", () => {
  function countingDown(
    countdownRemainingMs: number = START_COUNTDOWN_MS,
  ): GameState {
    return playing({ status: "countdown", countdownRemainingMs });
  }

  it("counts down while in the countdown status", () => {
    const state = countingDown(2_500);

    const next = advanceCountdown(state, 1_000);

    expect(next.countdownRemainingMs).toBe(1_500);
    expect(next.status).toBe("countdown");
  });

  it("starts playing when the countdown reaches zero", () => {
    const state = countingDown(1_000);

    const next = advanceCountdown(state, 1_000);

    expect(next.status).toBe("playing");
    expect(next.countdownRemainingMs).toBeNull();
  });

  it("starts playing when the elapsed time overshoots the countdown", () => {
    const state = countingDown(500);

    const next = advanceCountdown(state, 2_000);

    expect(next.status).toBe("playing");
    expect(next.countdownRemainingMs).toBeNull();
  });

  it("ignores elapsedMs of 0 or negative and changes nothing", () => {
    const state = countingDown();

    expect(advanceCountdown(state, 0)).toBe(state);
    expect(advanceCountdown(state, -250)).toBe(state);
  });

  it.each(["ready", "playing", "paused", "gameover", "won"] as const)(
    "does nothing in status %s",
    (status) => {
      const state = playing({ status, countdownRemainingMs: 2_000 });

      expect(advanceCountdown(state, 1_000)).toBe(state);
    },
  );

  it("does nothing when no countdown is running", () => {
    const state = playing({ status: "countdown", countdownRemainingMs: null });

    expect(advanceCountdown(state, 1_000)).toBe(state);
  });

  it("does not mutate the input state", () => {
    const state = countingDown(2_500);

    advanceCountdown(state, 1_000);

    expect(state.countdownRemainingMs).toBe(2_500);
    expect(state.status).toBe("countdown");
  });
});

describe("spawnFood", () => {
  it("picks the first free cell at RNG 0", () => {
    const snake = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ];

    expect(spawnFood(snake, 3, 2, firstFree)).toEqual({ x: 2, y: 0 });
  });

  it("picks the last free cell at RNG near 1", () => {
    const snake = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ];

    expect(spawnFood(snake, 3, 2, () => 0.999)).toEqual({ x: 2, y: 1 });
  });

  it("returns null when the board is full", () => {
    const snake = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ];

    expect(spawnFood(snake, 2, 2, firstFree)).toBeNull();
  });

  it("throws RangeError for RNG outside [0, 1)", () => {
    const snake = [{ x: 0, y: 0 }];

    for (const value of [-0.1, 1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => spawnFood(snake, 3, 2, () => value)).toThrow(RangeError);
    }
  });

  it("accepts RNG values just below 1", () => {
    const snake = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ];

    expect(spawnFood(snake, 3, 2, () => 0.999)).toEqual({ x: 2, y: 1 });
  });
});

describe("movePoint", () => {
  it("moves a point in the given direction", () => {
    expect(movePoint({ x: 3, y: 4 }, "up")).toEqual({ x: 3, y: 3 });
    expect(movePoint({ x: 3, y: 4 }, "down")).toEqual({ x: 3, y: 5 });
    expect(movePoint({ x: 3, y: 4 }, "left")).toEqual({ x: 2, y: 4 });
    expect(movePoint({ x: 3, y: 4 }, "right")).toEqual({ x: 4, y: 4 });
  });
});

describe("collisions", () => {
  it("detects walls on all four edges", () => {
    expect(hitsWall({ x: -1, y: 0 }, 20, 20)).toBe(true);
    expect(hitsWall({ x: 0, y: -1 }, 20, 20)).toBe(true);
    expect(hitsWall({ x: 20, y: 0 }, 20, 20)).toBe(true);
    expect(hitsWall({ x: 0, y: 20 }, 20, 20)).toBe(true);
    expect(hitsWall({ x: 0, y: 0 }, 20, 20)).toBe(false);
  });

  it("detects a collision with its own body", () => {
    const body = [
      { x: 5, y: 5 },
      { x: 6, y: 5 },
    ];

    expect(hitsSnake({ x: 6, y: 5 }, body)).toBe(true);
    expect(hitsSnake({ x: 7, y: 5 }, body)).toBe(false);
  });
});

describe("wall collisions in all directions", () => {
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
  ])("ends at the wall with gameover for $direction", ({ direction, snake }) => {
    const state = playing({ direction, snake });

    const next = step(state);

    expect(next.status).toBe("gameover");
    expect(next.snake).toEqual(state.snake);
  });
});

describe("step without eating", () => {
  it("moves the snake and keeps its length", () => {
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

  it("does not change the input state", () => {
    const state = playing();
    step(state);

    expect(state.snake[0]).toEqual({ x: 10, y: 10 });
  });

  it("does nothing while the game is not running", () => {
    const ready = createGame(20, 20, 3, firstFree);
    expect(step(ready)).toBe(ready);

    const over = playing({ status: "gameover" });
    expect(step(over)).toBe(over);
  });

  it("ends the game at the wall", () => {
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

  it("ends the game on collision with the body", () => {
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

  it("allows moving into the old tail cell", () => {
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

describe("step with food", () => {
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

  it("grows the snake without removing the tail", () => {
    const next = step(eating(), firstFree);

    expect(next.snake).toEqual([
      { x: 11, y: 10 },
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ]);
  });

  it("increases the score and spawns new food", () => {
    const next = step(eating(), firstFree);

    expect(next.score).toBe(1);
    expect(next.status).toBe("playing");
    expect(next.food).toEqual({ x: 0, y: 0 });
  });

  it("increases foodEaten only when eating", () => {
    const eaten = step(eating(), firstFree);
    const moved = step(playing({ foodEaten: 4 }), firstFree);

    expect(eaten.foodEaten).toBe(1);
    expect(moved.foodEaten).toBe(4);
  });

  it("never places new food on the snake", () => {
    for (const value of [0, 0.25, 0.5, 0.75, 0.99]) {
      const next = step(eating(), () => value);

      expect(next.food).not.toBeNull();
      if (next.food) {
        expect(hitsSnake(next.food, next.snake)).toBe(false);
      }
    }
  });

  it("wins when the snake fills the whole board", () => {
    const state: GameState = {
      width: 2,
      height: 1,
      snake: [{ x: 1, y: 0 }],
      direction: "left",
      pendingDirections: [],
      status: "playing",
      countdownRemainingMs: null,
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

  it("wins when food is on the last free cell", () => {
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
      countdownRemainingMs: null,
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

describe("step with time bonus", () => {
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

  it("gives a 3-second bonus and one point when eating in time mode", () => {
    const next = step(eatingTimed(30_000), firstFree);

    expect(next.score).toBe(1);
    expect(next.timeRemainingMs).toBe(33_000);
  });

  it("uses the selected starting duration in time attack", () => {
    const next = step(eatingTimed(59_000, 90_000), firstFree);

    expect(next.timeRemainingMs).toBe(62_000);
  });

  it("caps the bonus at the maximum time attack duration", () => {
    const next = step(eatingTimed(89_000), firstFree);

    expect(next.timeRemainingMs).toBe(TIME_ATTACK_DURATION_MS);
  });

  it("caps the bonus at the selected time attack duration", () => {
    const next = step(eatingTimed(119_000, 120_000), firstFree);

    expect(next.timeRemainingMs).toBe(120_000);
  });

  it("gives no bonus without eating", () => {
    const state = playing({
      mode: "time_attack",
      timeRemainingMs: 30_000,
    });

    const next = step(state);

    expect(next.timeRemainingMs).toBe(30_000);
  });

  it.each(["classic", "endless"] as const)(
    "leaves the %s mode unchanged without a countdown",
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

  it("does not change the input state", () => {
    const state = eatingTimed(30_000);

    step(state, firstFree);

    expect(state.timeRemainingMs).toBe(30_000);
    expect(state.score).toBe(0);
  });
});

describe("turn", () => {
  it("ignores the opposite of the current direction", () => {
    const state = playing();

    expect(turn(state, "left")).toBe(state);
  });

  it("ignores an immediate direction reversal and keeps moving", () => {
    const state = playing();
    const turned = turn(state, "left");

    expect(turned).toBe(state);

    const next = step(turned);

    expect(next.status).toBe("playing");
    expect(next.direction).toBe("right");
    expect(next.snake[0]).toEqual({ x: 11, y: 10 });
  });

  it("ignores a duplicate direction", () => {
    const state = playing();

    expect(turn(state, "right")).toBe(state);
  });

  it("ignores the opposite of the last planned direction", () => {
    const state = turn(playing(), "up");

    expect(turn(state, "down")).toBe(state);
  });

  it("plans two quick inputs in their order", () => {
    const state = turn(turn(playing(), "up"), "left");

    expect(state.pendingDirections).toEqual(["up", "left"]);
  });

  it("accepts at most two planned directions", () => {
    const state = turn(turn(turn(playing(), "up"), "left"), "up");

    expect(state.pendingDirections).toEqual(["up", "left"]);
    expect(state.pendingDirections).toHaveLength(MAX_PENDING_DIRECTIONS);
  });

  it("accepts a direction change during countdown so the player can prepare", () => {
    const state = playing({ status: "countdown", countdownRemainingMs: 2_000 });

    const next = turn(state, "up");

    expect(next.status).toBe("countdown");
    expect(next.pendingDirections).toEqual(["up"]);
  });

  it.each(["ready", "paused", "gameover", "won"] as const)(
    "ignores input in status %s",
    (status) => {
      const state = playing({ status });

      expect(turn(state, "up")).toBe(state);
    },
  );

  it("does not change the input state or its queue", () => {
    const state = playing();

    const next = turn(state, "up");

    expect(state.pendingDirections).toEqual([]);
    expect(next).not.toBe(state);
    expect(next.pendingDirections).toEqual(["up"]);
  });
});

describe("step with direction queue", () => {
  it("consumes exactly one planned direction per tick", () => {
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

  it("does nothing while the game is paused", () => {
    const paused = playing({ status: "paused" });

    expect(step(paused)).toBe(paused);
  });

  it("keeps the executed direction on a collision", () => {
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
  it("starts the countdown for a ready game without changing snake, food, or score", () => {
    const ready = createGame(20, 20, 3, firstFree);

    const next = startPauseOrRestart(ready);

    expect(next.status).toBe("countdown");
    expect(next.countdownRemainingMs).toBe(START_COUNTDOWN_MS);
    expect(next.snake).toEqual(ready.snake);
    expect(next.food).toEqual(ready.food);
    expect(next.score).toBe(ready.score);
    expect(next.pendingDirections).toEqual(ready.pendingDirections);
  });

  it("pauses a running game and clears any countdown", () => {
    const state = playing();

    const next = startPauseOrRestart(state);

    expect(next.status).toBe("paused");
    expect(next.countdownRemainingMs).toBeNull();
    expect(next).not.toBe(state);
  });

  it("cancels a running countdown when pausing", () => {
    const state = playing({
      status: "countdown",
      countdownRemainingMs: 2_000,
    });

    const next = startPauseOrRestart(state);

    expect(next.status).toBe("paused");
    expect(next.countdownRemainingMs).toBeNull();
  });

  it("does not change the input state when pausing", () => {
    const state = playing();
    const snakeBefore = state.snake.map((segment) => ({ ...segment }));

    startPauseOrRestart(state);

    expect(state.status).toBe("playing");
    expect(state.score).toBe(0);
    expect(state.snake).toEqual(snakeBefore);
    expect(state.food).toEqual({ x: 0, y: 0 });
    expect(state.pendingDirections).toEqual([]);
  });

  it("resumes a paused game with a countdown and its queue", () => {
    const paused = playing({
      status: "paused",
      pendingDirections: ["up"],
    });

    const next = startPauseOrRestart(paused);

    expect(next.status).toBe("countdown");
    expect(next.countdownRemainingMs).toBe(START_COUNTDOWN_MS);
    expect(next.pendingDirections).toEqual(["up"]);
  });

  it("starts a fresh round after gameover", () => {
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

  it("starts a fresh time round with a full countdown", () => {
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

  it("starts a fresh round after won", () => {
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

  it("restarts on a narrow board with a matching initial length", () => {
    const state = createGame(3, 3, 2, firstFree);

    const next = startPauseOrRestart({ ...state, status: "gameover" }, firstFree);

    expect(next.status).toBe("ready");
    expect(next.snake).toHaveLength(2);
  });

  it("restarts on a minimal board with length 1", () => {
    const state = createGame(2, 1, 1, firstFree);

    const next = startPauseOrRestart({ ...state, status: "won" }, firstFree);

    expect(next.status).toBe("ready");
    expect(next.snake).toHaveLength(1);
  });

  it("uses the injected RNG on restart", () => {
    const over = playing({ status: "gameover" });

    const firstFreeNext = startPauseOrRestart(over, firstFree);
    const lastFreeNext = startPauseOrRestart(over, () => 0.999);

    expect(firstFreeNext.food).toEqual({ x: 0, y: 0 });
    expect(lastFreeNext.food).toEqual({ x: 19, y: 19 });
  });

  it("does not change the input state", () => {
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
