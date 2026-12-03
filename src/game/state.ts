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

/** Obergrenze für geplante Richtungswechsel, damit Eingaben nicht beliebig stauen. */
export const MAX_PENDING_DIRECTIONS = 2;

/** Startlänge einer neuen Runde. */
export const DEFAULT_INITIAL_LENGTH = 3;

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
  initialLength: number = DEFAULT_INITIAL_LENGTH,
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
    pendingDirections: [],
    status: "ready",
    score: 0,
    food,
  };
}

/** Liefert die zuletzt geplante Richtung, sonst die aktuell ausgeführte. */
function lastPlannedDirection(state: GameState): Direction {
  return (
    state.pendingDirections[state.pendingDirections.length - 1] ??
    state.direction
  );
}

/**
 * Plant einen Richtungswechsel für den nächsten Tick. Reine Funktion: der
 * übergebene Zustand und seine Queue werden nicht verändert.
 */
export function turn(state: GameState, direction: Direction): GameState {
  if (state.status !== "playing") {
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
 * Startet, pausiert oder startet neu – je nach aktuellem Status. Nach einer
 * verlorenen oder gewonnenen Runde beginnt ein frisches Spiel.
 */
export function startPauseOrRestart(
  state: GameState,
  rng: Rng = Math.random,
): GameState {
  switch (state.status) {
    case "ready":
      return { ...state, status: "playing" };
    case "playing":
      return { ...state, status: "paused" };
    case "paused":
      return { ...state, status: "playing" };
    case "gameover":
    case "won": {
      // Sehr schmale, aber gültige Boards erlauben keine Startlänge von 3.
      const initialLength = Math.min(DEFAULT_INITIAL_LENGTH, state.width - 1);
      return createGame(state.width, state.height, initialLength, rng);
    }
  }
}

/**
 * Führt genau einen Tick aus. Reine Funktion: der übergebene Zustand wird
 * nicht verändert. Ohne laufendes Spiel passiert nichts.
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
    };
  }

  const nextHead = movePoint(head, direction);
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
    return {
      ...state,
      direction,
      pendingDirections,
      status: "gameover",
    };
  }

  const snake = eats
    ? [nextHead, ...state.snake]
    : [nextHead, ...state.snake.slice(0, -1)];

  if (!eats) {
    return { ...state, direction, pendingDirections, snake };
  }

  const score = state.score + 1;
  const food = spawnFood(snake, state.width, state.height, rng);
  return {
    ...state,
    direction,
    pendingDirections,
    snake,
    score,
    food,
    status: food === null ? "won" : "playing",
  };
}
