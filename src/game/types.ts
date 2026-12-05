export interface Point {
  x: number;
  y: number;
}

export type Direction = "up" | "down" | "left" | "right";

/** Injected source of randomness for reproducible tests. */
export type Rng = () => number;

export type GameStatus = "ready" | "playing" | "paused" | "gameover" | "won";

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
  status: GameStatus;
}
