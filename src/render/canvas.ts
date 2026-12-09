import {
  DEFAULT_CELL_SIZE,
  DEFAULT_THEME,
  HUD_FONT,
  HUD_HEIGHT,
  MIN_OVERLAY_TITLE_FONT_SIZE,
  OVERLAY_DETAIL_FONT,
  OVERLAY_TITLE_FONT_SIZE,
  START_COUNTDOWN_MS,
  THEME_COLORS,
  TIME_ATTACK_BONUS_MS,
  TIME_ATTACK_DURATION_MS,
  UI_FONT_FAMILY,
} from "../config";
import type { GameMode, Language, Theme, ThemeColors } from "../config";
import { DEFAULT_LANGUAGE } from "../config";
import { MESSAGES } from "../i18n";
import type {
  Direction,
  GameOverReason,
  GameState,
  GameStatus,
  Point,
} from "../game/types";

/** Single source of truth for logical canvas dimensions. */
export function canvasSize(
  state: GameState,
  cellSize: number = DEFAULT_CELL_SIZE,
): { width: number; height: number } {
  return {
    width: state.width * cellSize,
    height: state.height * cellSize + HUD_HEIGHT,
  };
}

/**
 * Set the backing store to physical pixels and the CSS size to logical pixels.
 * The returned context draws in logical pixels regardless of devicePixelRatio.
 */
export function fitCanvas(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
): CanvasRenderingContext2D {
  const dpr = window.devicePixelRatio || 1;

  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  const ctx = canvas.getContext("2d");
  if (ctx === null) {
    throw new Error("2D context is not available.");
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

export function scoreText(
  score: number,
  language: Language = DEFAULT_LANGUAGE,
): string {
  return `${MESSAGES[language].score}: ${score}`;
}

export function highscoreText(
  score: number,
  language: Language = DEFAULT_LANGUAGE,
): string {
  return `${MESSAGES[language].highscore}: ${score}`;
}

export function timeText(
  remainingMs: number,
  language: Language = DEFAULT_LANGUAGE,
): string {
  return `${MESSAGES[language].time}: ${Math.ceil(remainingMs / 1000)}s`;
}

/** Format a run duration as `M:SS` (for example `1:05`). */
export function formatDurationMs(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/** End-of-run values shown on the game over and won overlays. */
export interface OverlayStats {
  score: number;
  length: number;
  foodEaten: number;
  elapsedPlayMs: number;
}

function statsLines(stats: OverlayStats | null, language: Language): string[] {
  if (stats === null) {
    return [];
  }

  const messages = MESSAGES[language];
  return [
    `${messages.score}: ${stats.score}   ${messages.length}: ${stats.length}`,
    `${messages.food}: ${stats.foodEaten}   ${messages.time}: ${formatDurationMs(stats.elapsedPlayMs)}`,
  ];
}

function timeAttackBonusLine(
  language: Language,
  timeAttackDurationMs: number,
): string {
  const bonusSeconds = TIME_ATTACK_BONUS_MS / 1000;
  const maxSeconds = Math.round(timeAttackDurationMs / 1000);
  return MESSAGES[language].timeAttackReadyBonus
    .replace("{bonus}", String(bonusSeconds))
    .replace("{max}", String(maxSeconds));
}

/** Overlay text; an empty array means "draw nothing". */
export function overlayLines(
  status: GameStatus,
  gameOverReason: GameOverReason = null,
  mode: GameMode = "classic",
  stats: OverlayStats | null = null,
  language: Language = DEFAULT_LANGUAGE,
  timeAttackDurationMs: number = TIME_ATTACK_DURATION_MS,
  countdownRemainingMs: number | null = null,
): string[] {
  const messages = MESSAGES[language];

  switch (status) {
    case "ready":
      if (mode === "time_attack") {
        return [
          messages.timeAttackReadyTitle,
          timeAttackBonusLine(language, timeAttackDurationMs),
          `${messages.readyStart} - ${messages.readyMove}`,
        ];
      }
      return [messages.readyStart, messages.readyMove];
    case "countdown": {
      const seconds = Math.max(
        1,
        Math.ceil((countdownRemainingMs ?? START_COUNTDOWN_MS) / 1000),
      );
      return [String(seconds), messages.getReady];
    }
    case "paused":
      return [messages.paused, messages.pausedContinue];
    case "gameover": {
      const title = gameOverReason === "time" ? messages.timeUp : messages.gameOver;
      return [
        title,
        ...statsLines(stats, language),
        messages.newRound,
        messages.escapeMenu,
      ];
    }
    case "won":
      return [
        messages.won,
        ...statsLines(stats, language),
        messages.newRound,
        messages.escapeMenu,
      ];
    case "playing":
      return [];
  }
}

function drawBoard(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cellSize: number,
  colors: ThemeColors,
): void {
  for (let y = 0; y < state.height; y += 1) {
    for (let x = 0; x < state.width; x += 1) {
      ctx.fillStyle = (x + y) % 2 === 0 ? colors.boardLight : colors.boardDark;
      ctx.fillRect(x * cellSize, HUD_HEIGHT + y * cellSize, cellSize, cellSize);
    }
  }
}

export type FruitKind = "apple" | "cherry" | "banana" | "grape";

const FRUIT_KINDS: readonly FruitKind[] = ["apple", "cherry", "banana", "grape"];

/**
 * Pick the fruit based on the food cell. The look changes with each new food
 * without making the game logic aware of rendering details.
 */
export function fruitKindAt(food: Point): FruitKind {
  // The multipliers mix x and y so nearby cells usually show different fruit.
  const index = (food.x * 7 + food.y * 13) % FRUIT_KINDS.length;
  return FRUIT_KINDS[index] ?? "apple";
}

function drawApple(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  cellSize: number,
  colors: ThemeColors,
): void {
  const radius = cellSize * 0.3;
  const stemTop = centerY - radius - cellSize * 0.17;

  // A round body, stem, and leaf form a small apple.
  ctx.fillStyle = colors.food;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = colors.foodStem;
  ctx.fillRect(centerX - 1, stemTop, 2, cellSize * 0.21);

  ctx.fillStyle = colors.foodLeaf;
  ctx.beginPath();
  ctx.arc(centerX + cellSize * 0.18, stemTop + 1, cellSize * 0.1, 0, Math.PI * 2);
  ctx.fill();
}

function drawCherry(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  cellSize: number,
  colors: ThemeColors,
): void {
  const radius = cellSize * 0.3;
  const cherryRadius = radius * 0.45;

  // Two short stems sit above the cherries.
  ctx.fillStyle = colors.foodStem;
  ctx.fillRect(centerX - 1, centerY - radius, 2, radius);
  ctx.fillRect(centerX - radius * 0.4, centerY - radius * 0.4, 2, radius * 0.7);

  ctx.fillStyle = colors.foodCherry;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(
      centerX + side * radius * 0.5,
      centerY + radius * 0.45,
      cherryRadius,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}

function drawBanana(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  cellSize: number,
  colors: ThemeColors,
): void {
  const width = cellSize * 0.62;
  const height = cellSize * 0.32;

  // Two curves create a banana with a concave inner side.
  ctx.fillStyle = colors.foodBanana;
  ctx.beginPath();
  ctx.moveTo(centerX - width / 2, centerY + height / 2);
  ctx.quadraticCurveTo(centerX, centerY - height, centerX + width / 2, centerY + height / 2);
  ctx.quadraticCurveTo(centerX, centerY - height * 0.15, centerX - width / 2, centerY + height / 2);
  ctx.closePath();
  ctx.fill();
}

function drawGrape(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  cellSize: number,
  colors: ThemeColors,
): void {
  const radius = cellSize * 0.14;
  const offsets: Point[] = [
    { x: 0, y: -radius * 2 },
    { x: -radius * 1.6, y: -radius * 0.2 },
    { x: radius * 1.6, y: -radius * 0.2 },
    { x: -radius * 0.9, y: radius * 1.6 },
    { x: radius * 0.9, y: radius * 1.6 },
  ];

  ctx.fillStyle = colors.foodGrape;
  for (const offset of offsets) {
    ctx.beginPath();
    ctx.arc(centerX + offset.x, centerY + offset.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFood(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cellSize: number,
  colors: ThemeColors,
): void {
  if (state.food === null) {
    return;
  }

  const centerX = state.food.x * cellSize + cellSize / 2;
  const centerY = HUD_HEIGHT + state.food.y * cellSize + cellSize / 2 + 1;

  switch (fruitKindAt(state.food)) {
    case "apple":
      drawApple(ctx, centerX, centerY, cellSize, colors);
      break;
    case "cherry":
      drawCherry(ctx, centerX, centerY, cellSize, colors);
      break;
    case "banana":
      drawBanana(ctx, centerX, centerY, cellSize, colors);
      break;
    case "grape":
      drawGrape(ctx, centerX, centerY, cellSize, colors);
      break;
  }
}

/** Eye positions relative to the head center; "forward" follows movement. */
function eyeOffsets(direction: Direction, cellSize: number): Point[] {
  const forward = cellSize * 0.18;
  const side = cellSize * 0.2;

  switch (direction) {
    case "up":
      return [
        { x: -side, y: -forward },
        { x: side, y: -forward },
      ];
    case "down":
      return [
        { x: -side, y: forward },
        { x: side, y: forward },
      ];
    case "left":
      return [
        { x: -forward, y: -side },
        { x: -forward, y: side },
      ];
    case "right":
      return [
        { x: forward, y: -side },
        { x: forward, y: side },
      ];
  }
}

/** Unit vector in movement direction; the y axis points downward. */
function directionVector(direction: Direction): Point {
  switch (direction) {
    case "up":
      return { x: 0, y: -1 };
    case "down":
      return { x: 0, y: 1 };
    case "left":
      return { x: -1, y: 0 };
    case "right":
      return { x: 1, y: 0 };
  }
}

function drawSnakeHead(
  ctx: CanvasRenderingContext2D,
  head: Point,
  direction: Direction,
  cellSize: number,
  colors: ThemeColors,
): void {
  const centerX = head.x * cellSize + cellSize / 2;
  const centerY = HUD_HEIGHT + head.y * cellSize + cellSize / 2;
  const radius = cellSize / 2 - 1;
  const forward = directionVector(direction);
  const side = { x: -forward.y, y: forward.x };
  const forwardAngle = Math.atan2(forward.y, forward.x);
  const eyeRadius = Math.max(2, cellSize * 0.09);

  // Flat at the back, rounded at the front: the arc spans the front half.
  ctx.fillStyle = colors.snakeHead;
  ctx.beginPath();
  ctx.moveTo(centerX - side.x * radius, centerY - side.y * radius);
  ctx.arc(centerX, centerY, radius, forwardAngle - Math.PI / 2, forwardAngle + Math.PI / 2);
  ctx.lineTo(centerX - forward.x * radius + side.x * radius, centerY - forward.y * radius + side.y * radius);
  ctx.lineTo(centerX - forward.x * radius - side.x * radius, centerY - forward.y * radius - side.y * radius);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = colors.snakeEye;
  for (const eye of eyeOffsets(direction, cellSize)) {
    ctx.beginPath();
    ctx.arc(centerX + eye.x, centerY + eye.y, eyeRadius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSnake(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cellSize: number,
  colors: ThemeColors,
): void {
  const head = state.snake[0];
  const body = state.snake.slice(1);

  // Draw the body first so the head stays on top.
  body.forEach((segment) => {
    ctx.fillStyle = colors.snakeBody;
    ctx.fillRect(
      segment.x * cellSize + 1,
      HUD_HEIGHT + segment.y * cellSize + 1,
      cellSize - 2,
      cellSize - 2,
    );
  });

  if (head) {
    drawSnakeHead(ctx, head, state.direction, cellSize, colors);
  }
}

function drawHud(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  highscore: number,
  cellSize: number,
  language: Language,
  colors: ThemeColors,
): void {
  const { width } = canvasSize(state, cellSize);

  ctx.fillStyle = colors.hudBackground;
  ctx.fillRect(0, 0, width, HUD_HEIGHT);

  const textY = HUD_HEIGHT / 2;
  ctx.fillStyle = colors.hudText;
  ctx.font = HUD_FONT;
  ctx.textBaseline = "middle";

  ctx.textAlign = "left";
  ctx.fillText(scoreText(state.score, language), 12, textY);

  ctx.textAlign = "right";
  ctx.fillText(highscoreText(highscore, language), width - 12, textY);

  if (
    state.mode === "time_attack" &&
    state.timeRemainingMs !== null &&
    state.status !== "ready" &&
    state.status !== "won"
  ) {
    ctx.textAlign = "center";
    ctx.fillText(timeText(state.timeRemainingMs, language), width / 2, textY);
  }
}

/** Space between the overlay title and the canvas edges. */
const OVERLAY_TITLE_PADDING = 12;

/**
 * Shrink the title until it fits the canvas width. Long translations, such as
 * the German time attack title, would otherwise run off both edges.
 */
function fitTitleFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): void {
  for (
    let size = OVERLAY_TITLE_FONT_SIZE;
    size >= MIN_OVERLAY_TITLE_FONT_SIZE;
    size -= 2
  ) {
    ctx.font = `bold ${size}px ${UI_FONT_FAMILY}`;
    if (ctx.measureText(text).width <= maxWidth) {
      return;
    }
  }
}

function drawOverlay(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cellSize: number,
  language: Language,
  colors: ThemeColors,
): void {
  const stats: OverlayStats = {
    score: state.score,
    length: state.snake.length,
    foodEaten: state.foodEaten,
    elapsedPlayMs: state.elapsedPlayMs,
  };
  const lines = overlayLines(
    state.status,
    state.gameOverReason,
    state.mode,
    stats,
    language,
    state.timeAttackDurationMs ?? TIME_ATTACK_DURATION_MS,
    state.countdownRemainingMs,
  );
  if (lines.length === 0) {
    return;
  }

  const { width } = canvasSize(state, cellSize);
  const boardHeight = state.height * cellSize;
  const centerX = width / 2;
  const centerY = HUD_HEIGHT + boardHeight / 2;

  ctx.fillStyle = colors.overlayBackground;
  ctx.fillRect(0, HUD_HEIGHT, width, boardHeight);

  ctx.fillStyle = colors.overlayText;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  lines.forEach((line, index) => {
    if (index === 0) {
      fitTitleFont(ctx, line, width - OVERLAY_TITLE_PADDING * 2);
    } else {
      ctx.font = OVERLAY_DETAIL_FONT;
    }
    ctx.fillText(line, centerX, centerY - 12 + index * 30);
  });
}

export function draw(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  highscore: number = 0,
  cellSize: number = DEFAULT_CELL_SIZE,
  language: Language = DEFAULT_LANGUAGE,
  theme: Theme = DEFAULT_THEME,
): void {
  const { width, height } = canvasSize(state, cellSize);
  const colors = THEME_COLORS[theme];

  ctx.clearRect(0, 0, width, height);
  drawBoard(ctx, state, cellSize, colors);
  drawFood(ctx, state, cellSize, colors);
  drawSnake(ctx, state, cellSize, colors);
  drawHud(ctx, state, highscore, cellSize, language, colors);
  drawOverlay(ctx, state, cellSize, language, colors);
}
