import "./style.css";
import { createGame, startPauseOrRestart, step, turn } from "./game/state";
import { tickIntervalMs } from "./game/timing";
import { bindKeyboard } from "./input/keyboard";
import { DEFAULT_CELL_SIZE, draw } from "./render/canvas";

let state = createGame(20, 20);
const canvas = document.querySelector<HTMLCanvasElement>("#game");

if (!canvas) {
  throw new Error("Canvas #game wurde nicht gefunden.");
}

canvas.width = state.width * DEFAULT_CELL_SIZE;
canvas.height = state.height * DEFAULT_CELL_SIZE;

const context = canvas.getContext("2d");
if (!context) {
  throw new Error("2D-Kontext ist nicht verfügbar.");
}
const ctx: CanvasRenderingContext2D = context;

function render(): void {
  draw(ctx, state);
}

bindKeyboard(window, (action) => {
  if (action.type === "turn") {
    state = turn(state, action.direction);
  } else {
    state = startPauseOrRestart(state);
  }
  render();
});

const MAX_FRAME_MS = 250; // Nach Tab-Wechsel keine riesige Zeit aufholen.
let accumulatedMs = 0;
let lastTimestamp = performance.now();

function frame(timestamp: number): void {
  const elapsedMs = Math.min(timestamp - lastTimestamp, MAX_FRAME_MS);
  lastTimestamp = timestamp;

  if (state.status !== "playing") {
    accumulatedMs = 0;
  } else {
    accumulatedMs += elapsedMs;
    while (accumulatedMs >= tickIntervalMs(state.score)) {
      accumulatedMs -= tickIntervalMs(state.score);
      state = step(state);
      render();
      if (state.status !== "playing") {
        accumulatedMs = 0;
        break;
      }
    }
  }

  requestAnimationFrame(frame);
}

render();
requestAnimationFrame(frame);
