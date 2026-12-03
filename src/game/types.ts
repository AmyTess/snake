export type Direction = "up" | "down" | "left" | "right";

export interface Point {
  x: number;
  y: number;
}

export type GameStatus = "ready" | "playing" | "won" | "gameover";

/** Liefert eine Zahl in [0, 1). Wird injiziert, damit Tests reproduzierbar sind. */
export type Rng = () => number;

export interface GameState {
  width: number;
  height: number;
  /** Kopf zuerst, Schwanz zuletzt. */
  snake: Point[];
  direction: Direction;
  status: GameStatus;
  score: number;
  /** `null`, wenn kein Futter mehr auf dem Feld ist. */
  food: Point | null;
}
