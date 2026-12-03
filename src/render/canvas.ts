import type { GameState } from "../game/types";

export const DEFAULT_CELL_SIZE = 24;

export function draw(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cellSize: number = DEFAULT_CELL_SIZE,
): void {
  const boardWidth = state.width * cellSize;
  const boardHeight = state.height * cellSize;

  ctx.clearRect(0, 0, boardWidth, boardHeight);

  for (let y = 0; y < state.height; y += 1) {
    for (let x = 0; x < state.width; x += 1) {
      ctx.fillStyle = (x + y) % 2 === 0 ? "#111827" : "#0f172a";
      ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
    }
  }

  state.snake.forEach((segment, index) => {
    ctx.fillStyle = index === 0 ? "#4ade80" : "#22c55e";
    ctx.fillRect(
      segment.x * cellSize + 1,
      segment.y * cellSize + 1,
      cellSize - 2,
      cellSize - 2,
    );
  });
}
