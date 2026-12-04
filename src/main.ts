import "./style.css";
import { BOARD_HEIGHT, BOARD_WIDTH, MAX_FRAME_MS } from "./config";
import { createGame, startPauseOrRestart, step, turn } from "./game/state";
import { tickIntervalMs } from "./game/timing";
import { loadHighscore, resetHighscore, updateHighscore } from "./highscore";
import type { HighscoreStorage } from "./highscore";
import { bindKeyboard } from "./input/keyboard";
import { canvasSize, draw, fitCanvas } from "./render/canvas";

let state = createGame(BOARD_WIDTH, BOARD_HEIGHT);
const canvas = document.querySelector<HTMLCanvasElement>("#game");
const resetButton =
  document.querySelector<HTMLButtonElement>("#reset-highscore");

if (!canvas) {
  throw new Error("Canvas #game wurde nicht gefunden.");
}
if (!resetButton) {
  throw new Error("Button #reset-highscore wurde nicht gefunden.");
}

// Manche Browser (Privacy-Modus, Sandbox) verweigern localStorage; ohne Storage
// läuft das Spiel weiter, der Highscore hält nur bis zum Reload.
function getStorage(): HighscoreStorage {
  try {
    return window.localStorage;
  } catch {
    return {
      getItem: () => null,
      setItem: () => {},
    };
  }
}

const storage = getStorage();
let highscore = loadHighscore(storage);

const { width, height } = canvasSize(state);
let ctx = fitCanvas(canvas, width, height);

function render(): void {
  draw(ctx, state, highscore);
}

// Bei Zoom oder Monitorwechsel bleibt das Canvas so scharf.
window.addEventListener("resize", () => {
  ctx = fitCanvas(canvas, width, height);
  render();
});

bindKeyboard(window, (action) => {
  if (action.type === "turn") {
    state = turn(state, action.direction);
  } else {
    state = startPauseOrRestart(state);
  }
  render();
});

resetButton.addEventListener("click", () => {
  resetHighscore(storage);
  highscore = 0;
  render();
  // Die Leertaste gehört dem Spiel; ohne Fokus bliebe sie am Button hängen.
  canvas.focus();
});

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
      if (state.status === "gameover" || state.status === "won") {
        highscore = updateHighscore(storage, state.score);
      }
      render();
      if (state.status !== "playing") {
        accumulatedMs = 0;
        break;
      }
    }
  }

  requestAnimationFrame(frame);
}

canvas.focus();
render();
requestAnimationFrame(frame);
