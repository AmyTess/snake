import type { GameMode } from "../config";

export interface Point {
  x: number;
  y: number;
}

export type Direction = "up" | "down" | "left" | "right";

/** Injected source of randomness for reproducible tests. */
export type Rng = () => number;

export type GameStatus =
  | "ready"
  | "countdown"
  | "playing"
  | "paused"
  | "gameover"
  | "won";

/** Why a round ended; `null` while no game over has happened yet. */
export type GameOverReason = "collision" | "time" | null;

export interface GameState {
  width: number;
  height: number;
  snake: Point[];
  /** Current movement direction (also used for the next step). */
  direction: Direction;
  /**
   * Buffered direction inputs. They are consumed one by one per step so quick
   * key presses are not lost.
   */
  pendingDirections: Direction[];
  food: Point | null;
  score: number;
  /** Number of foods eaten in the current run. */
  foodEaten: number;
  /** Time the current run spent in the `playing` status. */
  elapsedPlayMs: number;
  status: GameStatus;
  /** Remaining start/resume countdown in ms; `null` when no countdown runs. */
  countdownRemainingMs: number | null;
  mode: GameMode;
  /** Countdown in timed modes, `null` in classic and endless. */
  timeRemainingMs: number | null;
  /** Selected Time Attack cap for this run; `null` outside time attack. */
  timeAttackDurationMs: number | null;
  gameOverReason: GameOverReason;
}
