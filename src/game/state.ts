import type { Direction, GameState, Point, Rng } from "./types";

const DELTAS: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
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
 * Wählt zufällig eine freie Zelle. Liefert `null`, wenn das Board voll ist.
 * Die Reihenfolge der freien Zellen ist zeilenweise und damit deterministisch.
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
      `RNG muss eine endliche Zahl in [0, 1) liefern, erhalten: ${String(roll)}`,
    );
  }

  const index = Math.floor(roll * free.length);
  return free[index] ?? null;
}

export function createGame(
  width: number,
  height: number,
  initialLength: number = 3,
  rng: Rng = Math.random,
): GameState {
  if (!Number.isInteger(width) || width < 1) {
    throw new RangeError(
      `width muss eine positive Ganzzahl sein, erhalten: ${String(width)}`,
    );
  }
  if (!Number.isInteger(height) || height < 1) {
    throw new RangeError(
      `height muss eine positive Ganzzahl sein, erhalten: ${String(height)}`,
    );
  }
  if (!Number.isInteger(initialLength) || initialLength < 1) {
    throw new RangeError(
      `initialLength muss eine positive Ganzzahl sein, erhalten: ${String(initialLength)}`,
    );
  }
  if (width < initialLength + 1) {
    throw new RangeError(
      `width (${width}) muss mindestens initialLength + 1 (${initialLength + 1}) sein, damit die Schlange Platz nach rechts hat.`,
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
      "Kein freies Feld für Futter gefunden, obwohl das Board nicht voll ist.",
    );
  }

  return {
    width,
    height,
    snake,
    direction: "right",
    status: "ready",
    score: 0,
    food,
  };
}

/**
 * Führt genau einen Tick aus. Reine Funktion: der übergebene Zustand wird
 * nicht verändert. Ohne laufendes Spiel passiert nichts.
 */
export function step(state: GameState, rng: Rng = Math.random): GameState {
  if (state.status !== "playing") {
    return state;
  }

  const head = state.snake[0];
  if (!head) {
    return { ...state, status: "gameover" };
  }

  const nextHead = movePoint(head, state.direction);
  const eats =
    state.food !== null &&
    nextHead.x === state.food.x &&
    nextHead.y === state.food.y;

  // Beim Wachstum bleibt der Schwanz stehen und ist damit nicht frei.
  const body = eats ? state.snake : state.snake.slice(0, -1);
  if (
    hitsWall(nextHead, state.width, state.height) ||
    hitsSnake(nextHead, body)
  ) {
    return { ...state, status: "gameover" };
  }

  const snake = eats
    ? [nextHead, ...state.snake]
    : [nextHead, ...state.snake.slice(0, -1)];

  if (!eats) {
    return { ...state, snake };
  }

  const score = state.score + 1;
  const food = spawnFood(snake, state.width, state.height, rng);
  return {
    ...state,
    snake,
    score,
    food,
    status: food === null ? "won" : "playing",
  };
}
