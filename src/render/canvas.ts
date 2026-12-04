import {
  BOARD_DARK_COLOR,
  BOARD_LIGHT_COLOR,
  DEFAULT_CELL_SIZE,
  FOOD_BANANA_COLOR,
  FOOD_CHERRY_COLOR,
  FOOD_COLOR,
  FOOD_GRAPE_COLOR,
  FOOD_LEAF_COLOR,
  FOOD_STEM_COLOR,
  HUD_BACKGROUND_COLOR,
  HUD_FONT,
  HUD_HEIGHT,
  HUD_TEXT_COLOR,
  OVERLAY_BACKGROUND_COLOR,
  OVERLAY_DETAIL_FONT,
  OVERLAY_TEXT_COLOR,
  OVERLAY_TITLE_FONT,
  SNAKE_BODY_COLOR,
  SNAKE_EYE_COLOR,
  SNAKE_HEAD_COLOR,
} from "../config";
import type { Direction, GameState, GameStatus, Point } from "../game/types";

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
      return ["Game over", "Leertaste für eine neue Runde", "Esc für das Menü"];
    case "won":
      return ["Gewonnen!", "Leertaste für eine neue Runde", "Esc für das Menü"];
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

export type FruitKind = "apple" | "cherry" | "banana" | "grape";

const FRUIT_KINDS: readonly FruitKind[] = [
  "apple",
  "cherry",
  "banana",
  "grape",
];

/**
 * Wählt die Frucht anhand der Futterzelle. So wechselt die Optik mit jedem
 * neuen Futter, ohne dass die Spiellogik etwas über Darstellung wissen muss.
 */
export function fruitKindAt(food: Point): FruitKind {
  // Die Multiplikatoren mischen x und y, damit benachbarte Zellen möglichst
  // unterschiedliche Früchte zeigen.
  const index = (food.x * 7 + food.y * 13) % FRUIT_KINDS.length;
  return FRUIT_KINDS[index] ?? "apple";
}

function drawApple(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  cellSize: number,
): void {
  const radius = cellSize * 0.3;
  const stemTop = centerY - radius - cellSize * 0.17;

  // Runder Körper, Stiel und Blatt ergeben einen kleinen Apfel.
  ctx.fillStyle = FOOD_COLOR;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = FOOD_STEM_COLOR;
  ctx.fillRect(centerX - 1, stemTop, 2, cellSize * 0.21);

  ctx.fillStyle = FOOD_LEAF_COLOR;
  ctx.beginPath();
  ctx.arc(
    centerX + cellSize * 0.18,
    stemTop + 1,
    cellSize * 0.1,
    0,
    Math.PI * 2,
  );
  ctx.fill();
}

function drawCherry(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  cellSize: number,
): void {
  const radius = cellSize * 0.3;
  const cherryRadius = radius * 0.45;

  // Zwei kurze Stiele sitzen über den Kirschen.
  ctx.fillStyle = FOOD_STEM_COLOR;
  ctx.fillRect(centerX - 1, centerY - radius, 2, radius);
  ctx.fillRect(
    centerX - radius * 0.4,
    centerY - radius * 0.4,
    2,
    radius * 0.7,
  );

  ctx.fillStyle = FOOD_CHERRY_COLOR;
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
): void {
  const width = cellSize * 0.62;
  const height = cellSize * 0.32;

  // Zwei Kurven ergeben eine Banane mit konkaver Innenseite.
  ctx.fillStyle = FOOD_BANANA_COLOR;
  ctx.beginPath();
  ctx.moveTo(centerX - width / 2, centerY + height / 2);
  ctx.quadraticCurveTo(
    centerX,
    centerY - height,
    centerX + width / 2,
    centerY + height / 2,
  );
  ctx.quadraticCurveTo(
    centerX,
    centerY - height * 0.15,
    centerX - width / 2,
    centerY + height / 2,
  );
  ctx.closePath();
  ctx.fill();
}

function drawGrape(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  cellSize: number,
): void {
  const radius = cellSize * 0.14;
  const offsets: Point[] = [
    { x: 0, y: -radius * 2 },
    { x: -radius * 1.6, y: -radius * 0.2 },
    { x: radius * 1.6, y: -radius * 0.2 },
    { x: -radius * 0.9, y: radius * 1.6 },
    { x: radius * 0.9, y: radius * 1.6 },
  ];

  ctx.fillStyle = FOOD_GRAPE_COLOR;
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
): void {
  if (state.food === null) {
    return;
  }

  const centerX = state.food.x * cellSize + cellSize / 2;
  const centerY = HUD_HEIGHT + state.food.y * cellSize + cellSize / 2 + 1;

  switch (fruitKindAt(state.food)) {
    case "apple":
      drawApple(ctx, centerX, centerY, cellSize);
      break;
    case "cherry":
      drawCherry(ctx, centerX, centerY, cellSize);
      break;
    case "banana":
      drawBanana(ctx, centerX, centerY, cellSize);
      break;
    case "grape":
      drawGrape(ctx, centerX, centerY, cellSize);
      break;
  }
}

/** Augen relativ zur Kopfmitte; "vorn" liegt in Bewegungsrichtung. */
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

/** Einheitsvektor in Bewegungsrichtung; die y-Achse zeigt nach unten. */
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
): void {
  const centerX = head.x * cellSize + cellSize / 2;
  const centerY = HUD_HEIGHT + head.y * cellSize + cellSize / 2;
  const radius = cellSize / 2 - 1;
  const forward = directionVector(direction);
  const side = { x: -forward.y, y: forward.x };
  const forwardAngle = Math.atan2(forward.y, forward.x);
  const eyeRadius = Math.max(2, cellSize * 0.09);

  // Hinten gerade, vorne halbrund: Der Bogen spannt die halbe Vorderseite auf.
  ctx.fillStyle = SNAKE_HEAD_COLOR;
  ctx.beginPath();
  ctx.moveTo(centerX - side.x * radius, centerY - side.y * radius);
  ctx.arc(
    centerX,
    centerY,
    radius,
    forwardAngle - Math.PI / 2,
    forwardAngle + Math.PI / 2,
  );
  ctx.lineTo(
    centerX - forward.x * radius + side.x * radius,
    centerY - forward.y * radius + side.y * radius,
  );
  ctx.lineTo(
    centerX - forward.x * radius - side.x * radius,
    centerY - forward.y * radius - side.y * radius,
  );
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = SNAKE_EYE_COLOR;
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
): void {
  const head = state.snake[0];
  const body = state.snake.slice(1);

  // Erst den Körper, dann den Kopf, damit der Kopf oben liegt.
  body.forEach((segment) => {
    ctx.fillStyle = SNAKE_BODY_COLOR;
    ctx.fillRect(
      segment.x * cellSize + 1,
      HUD_HEIGHT + segment.y * cellSize + 1,
      cellSize - 2,
      cellSize - 2,
    );
  });

  if (head) {
    drawSnakeHead(ctx, head, state.direction, cellSize);
  }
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
