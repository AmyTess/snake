export type Direction = "up" | "down" | "left" | "right";

export interface Point {
  x: number;
  y: number;
}

export type GameStatus = "ready" | "playing" | "gameover";

export interface GameState {
  width: number;
  height: number;
  /** Kopf zuerst, Schwanz zuletzt. */
  snake: Point[];
  direction: Direction;
  status: GameStatus;
  score: number;
}
