import "./style.css";
import { BOARD_HEIGHT, BOARD_WIDTH, MAX_FRAME_MS } from "./config";
import type { Tempo } from "./config";
import { createGame, startPauseOrRestart, step, turn } from "./game/state";
import { tickIntervalMs } from "./game/timing";
import {
  loadHighscore,
  loadScores,
  recordScore,
  resetHighscore,
} from "./highscore";
import { bindKeyboard } from "./input/keyboard";
import type { InputAction } from "./input/keyboard";
import { canvasSize, draw, fitCanvas } from "./render/canvas";
import { isTempo, loadTempo, saveTempo } from "./settings";
import type { StorageLike } from "./storage";

type MenuScreen =
  | "main"
  | "pause"
  | "scores"
  | "instructions"
  | "settings"
  | "none";

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (element === null) {
    throw new Error(`Element ${selector} wurde nicht gefunden.`);
  }

  return element;
}

const canvas = requireElement<HTMLCanvasElement>("#game");
const screens = {
  main: requireElement<HTMLElement>("#main-menu"),
  pause: requireElement<HTMLElement>("#pause-menu"),
  scores: requireElement<HTMLElement>("#leaderboard"),
  instructions: requireElement<HTMLElement>("#instructions"),
  settings: requireElement<HTMLElement>("#settings"),
};
const scoreList = requireElement<HTMLOListElement>("#score-list");
const scoreEmpty = requireElement<HTMLElement>("#score-empty");

// Manche Browser (Privacy-Modus, Sandbox) verweigern localStorage; ohne Storage
// läuft das Spiel weiter, Highscore, Bestenliste und Tempo gelten nur bis zum
// Reload.
function getStorage(): StorageLike {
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
let tempo: Tempo = loadTempo(storage);
let state = createGame(BOARD_WIDTH, BOARD_HEIGHT);
let menuScreen: MenuScreen = "main";

const { width, height } = canvasSize(state);
let ctx = fitCanvas(canvas, width, height);

function render(): void {
  draw(ctx, state, highscore);
}

function renderScores(): void {
  const scores = loadScores(storage);
  scoreList.replaceChildren(
    ...scores.map((score) => {
      const item = document.createElement("li");
      item.textContent = String(score);
      return item;
    }),
  );
  scoreEmpty.hidden = scores.length > 0;
}

function showScreen(screen: MenuScreen): void {
  menuScreen = screen;
  screens.main.hidden = screen !== "main";
  screens.pause.hidden = screen !== "pause";
  screens.scores.hidden = screen !== "scores";
  screens.instructions.hidden = screen !== "instructions";
  screens.settings.hidden = screen !== "settings";

  if (screen === "scores") {
    renderScores();
  }

  if (screen === "none") {
    canvas.focus();
    return;
  }

  screens[screen].querySelector<HTMLElement>("button, input")?.focus();
}

function startNewGame(): void {
  state = createGame(BOARD_WIDTH, BOARD_HEIGHT);
  state = startPauseOrRestart(state);
  showScreen("none");
  render();
}

function pauseGame(): void {
  if (state.status !== "playing") {
    return;
  }

  state = startPauseOrRestart(state);
  showScreen("pause");
  render();
}

function resumeGame(): void {
  if (state.status !== "paused") {
    return;
  }

  state = startPauseOrRestart(state);
  showScreen("none");
  render();
}

function backToMenu(): void {
  state = createGame(BOARD_WIDTH, BOARD_HEIGHT);
  showScreen("main");
  render();
}

function handleEscape(): void {
  if (menuScreen === "pause") {
    resumeGame();
    return;
  }
  if (
    menuScreen === "scores" ||
    menuScreen === "instructions" ||
    menuScreen === "settings"
  ) {
    showScreen("main");
    return;
  }
  if (menuScreen !== "none") {
    return;
  }
  if (state.status === "playing") {
    pauseGame();
    return;
  }
  if (state.status === "gameover" || state.status === "won") {
    backToMenu();
  }
}

function handleAction(action: InputAction): void {
  if (action.type === "toggleMenu") {
    handleEscape();
    return;
  }

  // Solange ein Menü offen ist, gehören Tasten den Buttons und Eingabefeldern.
  if (menuScreen !== "none") {
    return;
  }

  if (action.type === "turn") {
    state = turn(state, action.direction);
    render();
    return;
  }

  if (state.status === "playing") {
    pauseGame();
    return;
  }

  if (state.status === "gameover" || state.status === "won") {
    startNewGame();
  }
}

const actionHandlers: Record<string, () => void> = {
  start: startNewGame,
  resume: resumeGame,
  restart: startNewGame,
  menu: backToMenu,
  scores: () => showScreen("scores"),
  instructions: () => showScreen("instructions"),
  settings: () => showScreen("settings"),
  back: () => showScreen("main"),
  "reset-scores": () => {
    resetHighscore(storage);
    highscore = 0;
    render();
    renderScores();
  },
};

for (const button of document.querySelectorAll<HTMLButtonElement>(
  "[data-action]",
)) {
  button.addEventListener("click", () => {
    const action = button.dataset.action;
    if (action === undefined) {
      return;
    }

    actionHandlers[action]?.();
  });
}

function applyTempo(value: string): void {
  if (!isTempo(value)) {
    return;
  }

  tempo = value;
  saveTempo(storage, tempo);
}

for (const input of document.querySelectorAll<HTMLInputElement>(
  "input[name='tempo']",
)) {
  input.checked = input.value === tempo;
  input.addEventListener("change", () => {
    if (input.checked) {
      applyTempo(input.value);
    }
  });
}

window.addEventListener("resize", () => {
  ctx = fitCanvas(canvas, width, height);
  render();
});

bindKeyboard(
  window,
  handleAction,
  (action) => action.type === "toggleMenu" || menuScreen === "none",
);

let accumulatedMs = 0;
let lastTimestamp = performance.now();

function frame(timestamp: number): void {
  const elapsedMs = Math.min(timestamp - lastTimestamp, MAX_FRAME_MS);
  lastTimestamp = timestamp;

  if (state.status !== "playing" || menuScreen !== "none") {
    accumulatedMs = 0;
  } else {
    accumulatedMs += elapsedMs;
    while (accumulatedMs >= tickIntervalMs(state.score, tempo)) {
      accumulatedMs -= tickIntervalMs(state.score, tempo);
      state = step(state);
      if (state.status === "gameover" || state.status === "won") {
        const scores = recordScore(storage, state.score);
        highscore = scores[0] ?? 0;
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

showScreen("main");
render();
requestAnimationFrame(frame);
