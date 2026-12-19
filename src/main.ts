import "./style.css";
import { unlockAudio } from "./audio";
import {
  BOARD_SIZES,
  DEFAULT_CELL_SIZE,
  DEFAULT_INITIAL_LENGTH,
  MAX_FRAME_MS,
  MAX_PLAYER_NAME_LENGTH,
  TIME_ATTACK_BONUS_MS,
  timeAttackDurationMs,
} from "./config";
import type {
  BoardSize,
  GameMode,
  Language,
  Tempo,
  Theme,
  TimeAttackDurationSeconds,
} from "./config";
import {
  advanceCountdown,
  advancePlayTime,
  advanceTime,
  createGame,
  startPauseOrRestart,
  step,
  turn,
} from "./game/state";
import type { GameState } from "./game/types";
import { tickIntervalMs } from "./game/timing";
import { loadHighscore, qualifiesForScores } from "./highscore";
import {
  isGlobalLeaderboardEnabled,
  loadScores,
  recordScore,
  resetLocalHighscore,
} from "./leaderboard";
import { bindKeyboard } from "./input/keyboard";
import type { InputAction } from "./input/keyboard";
import { MESSAGES } from "./i18n";
import type { Messages } from "./i18n";
import { setMusicLevel, setMusicVolume, startMusic, stopMusic } from "./music";
import { loadPlayerName, savePlayerName } from "./player-name";
import {
  canvasSize,
  draw,
  fitCanvas,
  formatDurationMs,
} from "./render/canvas";
import {
  isBoardSize,
  isLanguage,
  isMode,
  isTempo,
  isTheme,
  isTimeAttackDuration,
  loadBoardSize,
  loadLanguage,
  loadMode,
  loadMusicVolume,
  loadSoundVolume,
  loadTempo,
  loadTheme,
  loadTimeAttackDuration,
  saveBoardSize,
  saveLanguage,
  saveMode,
  saveMusicVolume,
  saveSoundVolume,
  saveTempo,
  saveTheme,
  saveTimeAttackDuration,
} from "./settings";
import { playEatSound, playRecordSound } from "./sound";
import type { StorageLike } from "./storage";

type MenuScreen =
  | "main"
  | "pause"
  | "scores"
  | "save-score"
  | "instructions"
  | "settings"
  | "none";

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (element === null) {
    throw new Error(`Element ${selector} was not found.`);
  }

  return element;
}

const canvas = requireElement<HTMLCanvasElement>("#game");
const screens = {
  main: requireElement<HTMLElement>("#main-menu"),
  pause: requireElement<HTMLElement>("#pause-menu"),
  scores: requireElement<HTMLElement>("#leaderboard"),
  "save-score": requireElement<HTMLElement>("#save-score"),
  instructions: requireElement<HTMLElement>("#instructions"),
  settings: requireElement<HTMLElement>("#settings"),
};
const scoreList = requireElement<HTMLOListElement>("#score-list");
const scoreEmpty = requireElement<HTMLElement>("#score-empty");
const scoreStatus = requireElement<HTMLElement>("#score-status");
const resetScoresButton = requireElement<HTMLButtonElement>("#reset-scores-button");
const saveScoreForm = requireElement<HTMLFormElement>("#save-score-form");
const playerNameInput = requireElement<HTMLInputElement>("#player-name");
const finalScore = requireElement<HTMLElement>("#final-score");
const statsLength = requireElement<HTMLElement>("#stats-length");
const statsFood = requireElement<HTMLElement>("#stats-food");
const statsTime = requireElement<HTMLElement>("#stats-time");
const statsBest = requireElement<HTMLElement>("#stats-best");
const soundVolumeInput = requireElement<HTMLInputElement>("#sound-volume");
const musicVolumeInput = requireElement<HTMLInputElement>("#music-volume");
const soundVolumeValue = requireElement<HTMLElement>("#sound-volume-value");
const musicVolumeValue = requireElement<HTMLElement>("#music-volume-value");
const timeAttackDurationGroup = requireElement<HTMLElement>(
  "#time-attack-duration-group",
);

playerNameInput.maxLength = MAX_PLAYER_NAME_LENGTH;

// Some browsers block localStorage (privacy mode, sandbox). Without storage the
// game still runs, but high scores and settings only last until reload.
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
let mode: GameMode = loadMode(storage);
let timeAttackDurationSeconds: TimeAttackDurationSeconds =
  loadTimeAttackDuration(storage);
let boardSize: BoardSize = loadBoardSize(storage);
let language: Language = loadLanguage(storage);
let theme: Theme = loadTheme(storage);
let soundVolume = loadSoundVolume(storage);
let musicVolume = loadMusicVolume(storage);

function createFreshGame(): GameState {
  const { width, height } = BOARD_SIZES[boardSize];
  return createGame(
    width,
    height,
    DEFAULT_INITIAL_LENGTH,
    Math.random,
    mode,
    timeAttackDurationMs(timeAttackDurationSeconds),
  );
}

let state = createFreshGame();
let menuScreen: MenuScreen = "main";
let pendingScore: number | null = null;
// Best score of the current page session. RAM only, so a reload resets it.
let bestScoreThisSession = 0;

let ctx = fitCanvas(canvas, canvasSize(state).width, canvasSize(state).height);

function refitCanvasToState(): void {
  const size = canvasSize(state);
  ctx = fitCanvas(canvas, size.width, size.height);
}

function render(): void {
  draw(ctx, state, highscore, DEFAULT_CELL_SIZE, language, theme);
}

function isMessageKey(value: string): value is keyof Messages {
  return Object.hasOwn(MESSAGES.en, value);
}

function showFinalScore(score: number): void {
  const messages = MESSAGES[language];
  const unit = score === 1 ? messages.point : messages.points;
  finalScore.textContent = `${score} ${unit}`;
}

function applyLanguage(value: Language): void {
  language = value;
  document.documentElement.lang = value;

  const messages = MESSAGES[value];
  for (const element of document.querySelectorAll<HTMLElement>("[data-i18n]")) {
    const key = element.dataset.i18n;
    if (key !== undefined && isMessageKey(key)) {
      element.textContent = messages[key];
    }
  }

  const instructionsTimeAttack = document.querySelector<HTMLElement>(
    "#instructions-time-attack",
  );
  if (instructionsTimeAttack !== null) {
    const bonusSeconds = TIME_ATTACK_BONUS_MS / 1000;
    instructionsTimeAttack.textContent = messages.instructionsTimeAttack
      .replace("{bonus}", String(bonusSeconds))
      .replace("{max}", String(timeAttackDurationSeconds));
  }

  for (const element of document.querySelectorAll<HTMLElement>(
    "[data-i18n-aria]",
  )) {
    const key = element.dataset.i18nAria;
    if (key !== undefined && isMessageKey(key)) {
      element.setAttribute("aria-label", messages[key]);
    }
  }

  canvas.setAttribute("aria-label", messages.gameBoard);

  // The final score is formatted with the current language's point unit.
  if (pendingScore !== null) {
    showFinalScore(pendingScore);
  }

  render();
}

function applyTheme(value: Theme): void {
  theme = value;
  document.documentElement.dataset.theme = value;
  render();
}

function applyMusicLevel(): void {
  setMusicLevel(menuScreen === "none" ? "game" : "menu");
}

function startMusicIfEnabled(): void {
  if (musicVolume <= 0) {
    return;
  }

  startMusic();
  applyMusicLevel();
}

function renderScoreEntries(scores: { name: string; score: number }[]): void {
  scoreList.replaceChildren(
    ...scores.map((entry) => {
      const item = document.createElement("li");
      const name = document.createElement("span");
      const points = document.createElement("span");

      name.className = "score-name";
      name.textContent = entry.name;
      points.className = "score-score";
      points.textContent = String(entry.score);

      item.append(name, points);
      return item;
    }),
  );
  scoreEmpty.hidden = scores.length > 0;
}

async function renderScores(): Promise<void> {
  const messages = MESSAGES[language];
  const globalEnabled = isGlobalLeaderboardEnabled();
  resetScoresButton.hidden = globalEnabled;
  scoreStatus.textContent = globalEnabled
    ? messages.loadingScores
    : messages.localScoresInfo;
  scoreStatus.hidden = false;

  const result = await loadScores(storage);
  renderScoreEntries(result.scores);
  highscore = result.scores[0]?.score ?? highscore;
  resetScoresButton.hidden = result.global;
  render();

  if (!result.global) {
    scoreStatus.textContent = messages.localScoresInfo;
    scoreStatus.hidden = false;
    return;
  }

  if (result.error) {
    scoreStatus.textContent = messages.scoresLoadError;
    scoreStatus.hidden = false;
    return;
  }

  scoreStatus.textContent = messages.globalScoresInfo;
  scoreStatus.hidden = false;
}

function showScreen(screen: MenuScreen): void {
  menuScreen = screen;
  screens.main.hidden = screen !== "main";
  screens.pause.hidden = screen !== "pause";
  screens.scores.hidden = screen !== "scores";
  screens["save-score"].hidden = screen !== "save-score";
  screens.instructions.hidden = screen !== "instructions";
  screens.settings.hidden = screen !== "settings";
  applyMusicLevel();

  if (screen === "scores") {
    void renderScores();
  }

  if (screen === "none") {
    canvas.focus();
    return;
  }

  screens[screen].querySelector<HTMLElement>("button, input")?.focus();
}

function updateSessionBest(score: number): void {
  bestScoreThisSession = Math.max(bestScoreThisSession, score);
}

function showRunStats(): void {
  statsLength.textContent = String(state.snake.length);
  statsFood.textContent = String(state.foodEaten);
  statsTime.textContent = formatDurationMs(state.elapsedPlayMs);
  statsBest.textContent = String(bestScoreThisSession);
}

function beginScoreEntry(): void {
  updateSessionBest(state.score);

  const canSaveScore = isGlobalLeaderboardEnabled()
    ? state.score > 0
    : qualifiesForScores(storage, state.score);
  if (!canSaveScore) {
    return;
  }

  playRecordSound(soundVolume / 100);

  pendingScore = state.score;
  showFinalScore(state.score);
  showRunStats();
  playerNameInput.value = loadPlayerName(storage, language);
  showScreen("save-score");
  playerNameInput.select();
}

async function submitScore(): Promise<void> {
  if (pendingScore === null) {
    return;
  }

  const name = playerNameInput.value;
  const score = pendingScore;
  savePlayerName(storage, name, language);
  pendingScore = null;
  showScreen("scores");
  scoreStatus.textContent = MESSAGES[language].savingScore;
  scoreStatus.hidden = false;

  const result = await recordScore(storage, name, score, language);
  highscore = result.scores[0]?.score ?? 0;
  renderScoreEntries(result.scores);
  render();

  if (result.global && result.error) {
    scoreStatus.textContent = MESSAGES[language].scoresSaveError;
    scoreStatus.hidden = false;
    return;
  }

  if (result.global) {
    scoreStatus.textContent = MESSAGES[language].globalScoresInfo;
    scoreStatus.hidden = false;
    return;
  }

  scoreStatus.textContent = MESSAGES[language].localScoresInfo;
  scoreStatus.hidden = false;
}

function discardScore(): void {
  pendingScore = null;
  showScreen("none");
  render();
}

function startNewGame(): void {
  state = createFreshGame();
  state = startPauseOrRestart(state);
  refitCanvasToState();
  showScreen("none");

  // Unlock audio inside a user action so the browser allows playback.
  if (soundVolume > 0 || musicVolume > 0) {
    unlockAudio();
  }
  startMusicIfEnabled();

  render();
}

function pauseGame(): void {
  if (state.status !== "playing" && state.status !== "countdown") {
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
  state = createFreshGame();
  refitCanvasToState();
  showScreen("main");
  render();
}

function handleEscape(): void {
  if (menuScreen === "pause") {
    resumeGame();
    return;
  }
  if (menuScreen === "save-score") {
    discardScore();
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
  if (state.status === "playing" || state.status === "countdown") {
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

  // While a menu is open, keys belong to buttons and form fields.
  if (menuScreen !== "none") {
    return;
  }

  if (action.type === "turn") {
    state = turn(state, action.direction);
    render();
    return;
  }

  if (state.status === "playing" || state.status === "countdown") {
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
  "discard-score": discardScore,
  "reset-scores": () => {
    if (isGlobalLeaderboardEnabled()) {
      return;
    }
    resetLocalHighscore(storage);
    highscore = 0;
    render();
    void renderScores();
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

saveScoreForm.addEventListener("submit", (event) => {
  event.preventDefault();
  submitScore();
});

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

function syncTimeAttackDurationVisibility(): void {
  timeAttackDurationGroup.hidden = mode !== "time_attack";
}

function applyMode(value: string): void {
  if (!isMode(value)) {
    return;
  }

  mode = value;
  saveMode(storage, mode);
  syncTimeAttackDurationVisibility();
}

for (const input of document.querySelectorAll<HTMLInputElement>(
  "input[name='mode']",
)) {
  input.checked = input.value === mode;
  input.addEventListener("change", () => {
    if (input.checked) {
      applyMode(input.value);
    }
  });
}

syncTimeAttackDurationVisibility();

function applyTimeAttackDuration(value: string): void {
  const parsed = Number(value);
  if (!isTimeAttackDuration(parsed)) {
    return;
  }

  timeAttackDurationSeconds = parsed;
  saveTimeAttackDuration(storage, timeAttackDurationSeconds);
  applyLanguage(language);
}

for (const input of document.querySelectorAll<HTMLInputElement>(
  "input[name='time-attack-duration']",
)) {
  input.checked = Number(input.value) === timeAttackDurationSeconds;
  input.addEventListener("change", () => {
    if (input.checked) {
      applyTimeAttackDuration(input.value);
    }
  });
}

function applyBoardSizeSetting(value: string): void {
  if (!isBoardSize(value)) {
    return;
  }

  boardSize = value;
  saveBoardSize(storage, boardSize);
}

for (const input of document.querySelectorAll<HTMLInputElement>(
  "input[name='board-size']",
)) {
  input.checked = input.value === boardSize;
  input.addEventListener("change", () => {
    if (input.checked) {
      applyBoardSizeSetting(input.value);
    }
  });
}

function applyLanguageSetting(value: string): void {
  if (!isLanguage(value)) {
    return;
  }

  saveLanguage(storage, value);
  applyLanguage(value);
}

for (const input of document.querySelectorAll<HTMLInputElement>(
  "input[name='language']",
)) {
  input.checked = input.value === language;
  input.addEventListener("change", () => {
    if (input.checked) {
      applyLanguageSetting(input.value);
    }
  });
}

function applyThemeSetting(value: string): void {
  if (!isTheme(value)) {
    return;
  }

  saveTheme(storage, value);
  applyTheme(value);
}

for (const input of document.querySelectorAll<HTMLInputElement>(
  "input[name='theme']",
)) {
  input.checked = input.value === theme;
  input.addEventListener("change", () => {
    if (input.checked) {
      applyThemeSetting(input.value);
    }
  });
}

function formatVolume(volume: number): string {
  return `${volume}%`;
}

function showSoundVolume(volume: number): void {
  soundVolumeInput.value = String(volume);
  soundVolumeValue.textContent = formatVolume(volume);
}

function showMusicVolume(volume: number): void {
  musicVolumeInput.value = String(volume);
  musicVolumeValue.textContent = formatVolume(volume);
}

showSoundVolume(soundVolume);
soundVolumeInput.addEventListener("input", () => {
  soundVolume = Number(soundVolumeInput.value);
  saveSoundVolume(storage, soundVolume);
  showSoundVolume(soundVolume);

  // A short preview gives immediate feedback when adjusting the slider.
  if (soundVolume > 0) {
    unlockAudio();
    playEatSound(soundVolume / 100);
  }
});

showMusicVolume(musicVolume);
setMusicVolume(musicVolume);
musicVolumeInput.addEventListener("input", () => {
  const previousVolume = musicVolume;
  musicVolume = Number(musicVolumeInput.value);
  saveMusicVolume(storage, musicVolume);
  showMusicVolume(musicVolume);

  if (musicVolume <= 0) {
    // Stop first to avoid a second fade, then store the muted volume factor.
    stopMusic();
    setMusicVolume(0);
    return;
  }

  setMusicVolume(musicVolume);
  if (previousVolume <= 0) {
    unlockAudio();
    startMusicIfEnabled();
  }
});

// Browsers allow audio only after a real user gesture. The first click or key
// press starts the title music.
function handleFirstGesture(): void {
  window.removeEventListener("pointerdown", handleFirstGesture);
  window.removeEventListener("keydown", handleFirstGesture);
  startMusicIfEnabled();
}

window.addEventListener("pointerdown", handleFirstGesture);
window.addEventListener("keydown", handleFirstGesture);

window.addEventListener("resize", () => {
  refitCanvasToState();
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

  if (menuScreen !== "none") {
    accumulatedMs = 0;
  } else if (state.status === "countdown") {
    state = advanceCountdown(state, elapsedMs);
    accumulatedMs = 0;
    render();
  } else if (state.status !== "playing") {
    accumulatedMs = 0;
  } else {
    state = advancePlayTime(state, elapsedMs);
    state = advanceTime(state, elapsedMs);
    if (state.status === "gameover" && state.gameOverReason === "time") {
      beginScoreEntry();
      render();
    }

    if (state.status === "playing") {
      accumulatedMs += elapsedMs;
      while (accumulatedMs >= tickIntervalMs(state.score, tempo, mode)) {
        accumulatedMs -= tickIntervalMs(state.score, tempo, mode);
        const previousScore = state.score;
        state = step(state);
        if (state.status === "gameover" || state.status === "won") {
          beginScoreEntry();
        }
        const ate = state.score > previousScore;
        if (ate && state.status === "playing") {
          playEatSound(soundVolume / 100);
        }
        render();
        if (state.status !== "playing") {
          accumulatedMs = 0;
          break;
        }
      }
    } else {
      accumulatedMs = 0;
    }
  }

  requestAnimationFrame(frame);
}

applyTheme(theme);
applyLanguage(language);
showScreen("main");
requestAnimationFrame(frame);
