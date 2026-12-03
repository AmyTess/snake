import type { GameState, GameStatus } from "../game/types";

export const DEFAULT_CELL_SIZE = 24;

/** Höhe der HUD-Leiste über dem Spielfeld. */
export const HUD_HEIGHT = 32;

export const FOOD_COLOR = "#f97316";
export const SNAKE_HEAD_COLOR = "#4ade80";
const SNAKE_BODY_COLOR = "#22c55e";
const BOARD_LIGHT_COLOR = "#111827";
const BOARD_DARK_COLOR = "#0f172a";
const HUD_BACKGROUND_COLOR = "#1e293b";
const HUD_TEXT_COLOR = "#e2e8f0";
const OVERLAY_BACKGROUND_COLOR = "rgba(2, 6, 23, 0.72)";
const OVERLAY_TEXT_COLOR = "#f8fafc";

const HUD_FONT = "16px system-ui, sans-serif";
const OVERLAY_TITLE_FONT = "bold 28px system-ui, sans-serif";
const OVERLAY_DETAIL_FONT = "16px system-ui, sans-serif";

/** Einzige Quelle für die Canvas-Maße in logischen Pixeln. */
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
 * Setzt den Backing-Store auf physische Pixel und die CSS-Größe auf logische
 * Pixel. Der zurückgegebene Kontext zeichnet dadurch in logischen Pixeln,
 * unabhängig vom devicePixelRatio.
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
    throw new Error("2D-Kontext ist nicht verfügbar.");
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

export function scoreText(score: number): string {
  return `Punkte: ${score}`;
}

export function highscoreText(score: number): string {
  return `Highscore: ${score}`;
}

/** Texte für das Overlay; ein leeres Array bedeutet "nichts zeichnen". */
export function overlayLines(status: GameStatus): string[] {
  switch (status) {
    case "ready":
      return ["Leertaste zum Starten", "Pfeiltasten oder WASD zum Lenken"];
    case "paused":
      return ["Pause", "Leertaste zum Weiter"];
    case "gameover":
      return ["Game over", "Leertaste für eine neue Runde"];
    case "won":
      return ["Gewonnen!", "Leertaste für eine neue Runde"];
    case "playing":
      return [];
  }
}

function drawBoard(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cellSize: number,
): void {
  for (let y = 0; y < state.height; y += 1) {
    for (let x = 0; x < state.width; x += 1) {
      ctx.fillStyle = (x + y) % 2 === 0 ? BOARD_LIGHT_COLOR : BOARD_DARK_COLOR;
      ctx.fillRect(
        x * cellSize,
        HUD_HEIGHT + y * cellSize,
        cellSize,
        cellSize,
      );
    }
  }
}

function drawFood(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cellSize: number,
): void {
  if (state.food === null) {
    return;
  }

  // Kleiner Rand, damit das Futter nicht mit den Kachelrändern verschmilzt.
  const padding = 4;
  ctx.fillStyle = FOOD_COLOR;
  ctx.fillRect(
    state.food.x * cellSize + padding,
    HUD_HEIGHT + state.food.y * cellSize + padding,
    cellSize - padding * 2,
    cellSize - padding * 2,
  );
}

function drawSnake(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cellSize: number,
): void {
  state.snake.forEach((segment, index) => {
    ctx.fillStyle = index === 0 ? SNAKE_HEAD_COLOR : SNAKE_BODY_COLOR;
    ctx.fillRect(
      segment.x * cellSize + 1,
      HUD_HEIGHT + segment.y * cellSize + 1,
      cellSize - 2,
      cellSize - 2,
    );
  });
}

function drawHud(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  highscore: number,
  cellSize: number,
): void {
  const { width } = canvasSize(state, cellSize);

  ctx.fillStyle = HUD_BACKGROUND_COLOR;
  ctx.fillRect(0, 0, width, HUD_HEIGHT);

  const textY = HUD_HEIGHT / 2;
  ctx.fillStyle = HUD_TEXT_COLOR;
  ctx.font = HUD_FONT;
  ctx.textBaseline = "middle";

  ctx.textAlign = "left";
  ctx.fillText(scoreText(state.score), 12, textY);

  ctx.textAlign = "right";
  ctx.fillText(highscoreText(highscore), width - 12, textY);
}

function drawOverlay(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cellSize: number,
): void {
  const lines = overlayLines(state.status);
  if (lines.length === 0) {
    return;
  }

  const { width } = canvasSize(state, cellSize);
  const boardHeight = state.height * cellSize;
  const centerX = width / 2;
  const centerY = HUD_HEIGHT + boardHeight / 2;

  ctx.fillStyle = OVERLAY_BACKGROUND_COLOR;
  ctx.fillRect(0, HUD_HEIGHT, width, boardHeight);

  ctx.fillStyle = OVERLAY_TEXT_COLOR;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  lines.forEach((line, index) => {
    ctx.font = index === 0 ? OVERLAY_TITLE_FONT : OVERLAY_DETAIL_FONT;
    ctx.fillText(line, centerX, centerY - 12 + index * 30);
  });
}

export function draw(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  highscore: number,
  cellSize: number = DEFAULT_CELL_SIZE,
): void {
  const { width, height } = canvasSize(state, cellSize);
  ctx.clearRect(0, 0, width, height);

  drawBoard(ctx, state, cellSize);
  drawFood(ctx, state, cellSize);
  drawSnake(ctx, state, cellSize);
  drawHud(ctx, state, highscore, cellSize);
  drawOverlay(ctx, state, cellSize);
}
