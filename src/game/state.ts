import type { Direction, GameState, Point } from "./types";

const DELTAS: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export function createGame(
  width: number,
  height: number,
  initialLength: number = 3,
): GameState {
  const startX = Math.floor(width / 2);
  const startY = Math.floor(height / 2);

  const snake: Point[] = [];
  for (let index = 0; index < initialLength; index += 1) {
    snake.push({ x: startX - index, y: startY });
  }

  return {
    width,
    height,
    snake,
    direction: "right",
    status: "ready",
    score: 0,
  };
}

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
 * Führt genau einen Tick aus. Reine Funktion: der übergebene Zustand wird
 * nicht verändert. Ohne laufendes Spiel passiert nichts.
 */
export function step(state: GameState): GameState {
  if (state.status !== "playing") {
    return state;
  }

  const head = state.snake[0];
  if (!head) {
    return { ...state, status: "gameover" };
  }

  const nextHead = movePoint(head, state.direction);

  // Die alte Schwanzzelle wird in diesem Tick frei – Kollision deshalb ohne
  // das letzte Segment prüfen. (Beim Wachstum ändert sich das in P2.)
  const body = state.snake.slice(0, -1);
  if (
    hitsWall(nextHead, state.width, state.height) ||
    hitsSnake(nextHead, body)
  ) {
    return { ...state, status: "gameover" };
  }

  const snake = [nextHead, ...state.snake.slice(0, -1)];
  return { ...state, snake };
}
