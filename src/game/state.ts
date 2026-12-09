import {
  DEFAULT_INITIAL_LENGTH,
  DEFAULT_MODE,
  MAX_PENDING_DIRECTIONS,
  START_COUNTDOWN_MS,
  TIME_ATTACK_BONUS_MS,
  TIME_ATTACK_DURATION_MS,
} from "../config";
import type { GameMode } from "../config";
import type { Direction, GameState, Point, Rng } from "./types";

const DELTAS: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITE: Record<Direction, Direction> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

export function movePoint(point: Point, direction: Direction): Point {
  const delta = DELTAS[direction];
  return { x: point.x + delta.x, y: point.y + delta.y };
}

export function hitsWall(point: Point, width: number, height: number): boolean {
  return point.x < 0 || point.y < 0 || point.x >= width || point.y >= height;
}

export function hitsSnake(point: Point, segments: readonly Point[]): boolean {
  return segments.some(
    (segment) => segment.x === point.x && segment.y === point.y,
  );
}

/**
 * Picks a random free cell. Returns `null` when the board is full.
 * Free cells are ordered row by row, so the result is deterministic for an RNG.
 */
export function spawnFood(
  snake: readonly Point[],
  width: number,
  height: number,
  rng: Rng = Math.random,
): Point | null {
  const occupied = new Set(
    snake.map((segment) => `${segment.x},${segment.y}`),
  );
  const free: Point[] = [];

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (!occupied.has(`${x},${y}`)) {
        free.push({ x, y });
      }
    }
  }

  if (free.length === 0) {
    return null;
  }

  const roll = rng();
  if (!Number.isFinite(roll) || roll < 0 || roll >= 1) {
    throw new RangeError(
      `RNG must return a finite number in [0, 1), got: ${String(roll)}`,
    );
  }

  const index = Math.floor(roll * free.length);
  return free[index] ?? null;
}

export function createGame(
  width: number,
  height: number,
  initialLength: number = DEFAULT_INITIAL_LENGTH,
  rng: Rng = Math.random,
  mode: GameMode = DEFAULT_MODE,
  timeAttackDurationMs: number = TIME_ATTACK_DURATION_MS,
): GameState {
  if (!Number.isInteger(width) || width < 1) {
    throw new RangeError(
      `width must be a positive integer, got: ${String(width)}`,
    );
  }
  if (!Number.isInteger(height) || height < 1) {
    throw new RangeError(
      `height must be a positive integer, got: ${String(height)}`,
    );
  }
  if (!Number.isInteger(initialLength) || initialLength < 1) {
    throw new RangeError(
      `initialLength must be a positive integer, got: ${String(initialLength)}`,
    );
  }
  if (width < initialLength + 1) {
    throw new RangeError(
      `width (${width}) must be at least initialLength + 1 (${initialLength + 1}) so the snake has room to the right.`,
    );
  }
  if (!Number.isFinite(timeAttackDurationMs) || timeAttackDurationMs <= 0) {
    throw new RangeError(
      `timeAttackDurationMs must be a positive number, got: ${String(timeAttackDurationMs)}`,
    );
  }

  const startX = Math.min(
    Math.max(Math.floor(width / 2), initialLength - 1),
    width - 2,
  );
  const startY = Math.floor(height / 2);

  const snake: Point[] = [];
  for (let index = 0; index < initialLength; index += 1) {
    snake.push({ x: startX - index, y: startY });
  }

  const food = spawnFood(snake, width, height, rng);
  if (food === null) {
    throw new Error(
      "No free cell for food found even though the board is not full.",
    );
  }

  return {
    width,
    height,
    snake,
    direction: "right",
    pendingDirections: [],
    status: "ready",
    countdownRemainingMs: null,
    score: 0,
    foodEaten: 0,
    elapsedPlayMs: 0,
    food,
    mode,
    timeRemainingMs: mode === "time_attack" ? timeAttackDurationMs : null,
    timeAttackDurationMs: mode === "time_attack" ? timeAttackDurationMs : null,
    gameOverReason: null,
  };
}

/**
 * Runs the 3-2-1 countdown before play starts or resumes. Only the countdown
 * status is affected; every other status keeps its state unchanged.
 */
export function advanceCountdown(
  state: GameState,
  elapsedMs: number,
): GameState {
  if (state.status !== "countdown" || state.countdownRemainingMs === null) {
    return state;
  }
  if (elapsedMs <= 0) {
    return state;
  }

  const countdownRemainingMs = state.countdownRemainingMs - elapsedMs;
  if (countdownRemainingMs > 0) {
    return { ...state, countdownRemainingMs };
  }

  return { ...state, status: "playing", countdownRemainingMs: null };
}

/**
 * Advances the countdown of a timed mode. Time only runs while playing, so
 * paused, menu, and not-yet-started games keep their remaining time.
 */
export function advanceTime(state: GameState, elapsedMs: number): GameState {
  if (state.status !== "playing" || state.timeRemainingMs === null) {
    return state;
  }
  if (elapsedMs <= 0) {
    return state;
  }

  const timeRemainingMs = Math.max(0, state.timeRemainingMs - elapsedMs);
  if (timeRemainingMs > 0) {
    return { ...state, timeRemainingMs };
  }

  return {
    ...state,
    timeRemainingMs: 0,
    status: "gameover",
    gameOverReason: "time",
  };
}

/**
 * Adds time survived while the game is running. Paused, menu, and finished
 * games keep their play time. Pure function: the given state is not modified.
 */
export function advancePlayTime(
  state: GameState,
  elapsedMs: number,
): GameState {
  if (state.status !== "playing" || elapsedMs <= 0) {
    return state;
  }

  return { ...state, elapsedPlayMs: state.elapsedPlayMs + elapsedMs };
}

/** Returns the last planned direction, or the one currently in use. */
function lastPlannedDirection(state: GameState): Direction {
  return (
    state.pendingDirections[state.pendingDirections.length - 1] ??
    state.direction
  );
}

/**
 * Plans a direction change for the next tick. Pure function: the given state
 * and its queue are not modified.
 */
export function turn(state: GameState, direction: Direction): GameState {
  if (state.status !== "playing" && state.status !== "countdown") {
    return state;
  }

  const lastPlanned = lastPlannedDirection(state);
  if (direction === lastPlanned) {
    return state;
  }
  if (direction === OPPOSITE[lastPlanned]) {
    return state;
  }
  if (state.pendingDirections.length >= MAX_PENDING_DIRECTIONS) {
    return state;
  }

  return {
    ...state,
    pendingDirections: [...state.pendingDirections, direction],
  };
}

/**
 * Starts, pauses, or restarts depending on the current status. After a lost or
 * won round a fresh game begins with the same mode and a reset countdown.
 */
export function startPauseOrRestart(
  state: GameState,
  rng: Rng = Math.random,
): GameState {
  switch (state.status) {
    case "ready":
      return {
        ...state,
        status: "countdown",
        countdownRemainingMs: START_COUNTDOWN_MS,
      };
    case "playing":
      return { ...state, status: "paused", countdownRemainingMs: null };
    case "paused":
      return {
        ...state,
        status: "countdown",
        countdownRemainingMs: START_COUNTDOWN_MS,
      };
    case "countdown":
      return { ...state, status: "paused", countdownRemainingMs: null };
    case "gameover":
    case "won": {
      // Very narrow but valid boards cannot fit the default start length of 3.
      const initialLength = Math.min(DEFAULT_INITIAL_LENGTH, state.width - 1);
      return createGame(
        state.width,
        state.height,
        initialLength,
        rng,
        state.mode,
        state.timeAttackDurationMs ?? TIME_ATTACK_DURATION_MS,
      );
    }
  }
}

/**
 * Runs exactly one tick. Pure function: the given state is not modified.
 * Nothing happens unless the game is playing.
 */
export function step(state: GameState, rng: Rng = Math.random): GameState {
  if (state.status !== "playing") {
    return state;
  }

  const [nextDirection, ...rest] = state.pendingDirections;
  const direction = nextDirection ?? state.direction;
  const pendingDirections = nextDirection ? rest : state.pendingDirections;

  const head = state.snake[0];
  if (!head) {
    return {
      ...state,
      direction,
      pendingDirections,
      status: "gameover",
      gameOverReason: "collision",
    };
  }

  const nextHead = movePoint(head, direction);
  const eats =
    state.food !== null &&
    nextHead.x === state.food.x &&
    nextHead.y === state.food.y;

  // While growing, the tail stays in place and is therefore not free.
  const body = eats ? state.snake : state.snake.slice(0, -1);
  if (
    hitsWall(nextHead, state.width, state.height) ||
    hitsSnake(nextHead, body)
  ) {
    return {
      ...state,
      direction,
      pendingDirections,
      status: "gameover",
      gameOverReason: "collision",
    };
  }

  const snake = eats
    ? [nextHead, ...state.snake]
    : [nextHead, ...state.snake.slice(0, -1)];

  if (!eats) {
    return { ...state, direction, pendingDirections, snake };
  }

  const score = state.score + 1;
  const foodEaten = state.foodEaten + 1;
  const food = spawnFood(snake, state.width, state.height, rng);
  const timeAttackMaxMs =
    state.timeAttackDurationMs ?? TIME_ATTACK_DURATION_MS;
  const timeRemainingMs =
    state.timeRemainingMs === null
      ? null
      : Math.min(
          timeAttackMaxMs,
          state.timeRemainingMs + TIME_ATTACK_BONUS_MS,
        );
  return {
    ...state,
    direction,
    pendingDirections,
    snake,
    score,
    foodEaten,
    food,
    timeRemainingMs,
    status: food === null ? "won" : "playing",
  };
}
