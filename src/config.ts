// Board / rules
export type BoardSize = "small" | "medium" | "large";

export const BOARD_SIZES: Record<BoardSize, { width: number; height: number }> = {
  small: { width: 16, height: 16 },
  medium: { width: 20, height: 20 },
  large: { width: 24, height: 24 },
};

export const DEFAULT_BOARD_SIZE: BoardSize = "medium";
export const DEFAULT_INITIAL_LENGTH = 3;
/** Upper limit for queued direction changes so inputs cannot pile up forever. */
export const MAX_PENDING_DIRECTIONS = 2;

// Language
export type Language = "en" | "de";
export const DEFAULT_LANGUAGE: Language = "en";

// Theme
export type Theme = "dark" | "light" | "high_contrast";
export const DEFAULT_THEME: Theme = "dark";

// Scoreboard
export const MAX_SCORES = 5;
/** Neutral fallback for old stored scores that have no name. */
export const DEFAULT_PLAYER_NAME = "Player";
export const MAX_PLAYER_NAME_LENGTH = 12;

// Audio
export const DEFAULT_VOLUME = 100;
export const MIN_VOLUME = 0;
export const MAX_VOLUME = 100;

// Tick
export type Tempo = "slow" | "normal" | "fast";
export type GameMode = "classic" | "endless" | "time_attack";

/** Allowed Time Attack starting durations shown in Settings. */
export const TIME_ATTACK_DURATIONS = [60, 90, 120] as const;
export type TimeAttackDurationSeconds = (typeof TIME_ATTACK_DURATIONS)[number];
export const DEFAULT_TIME_ATTACK_DURATION_SECONDS: TimeAttackDurationSeconds = 60;

/** Starting countdown for time attack mode: score as much as possible before it ends. */
export const TIME_ATTACK_DURATION_MS =
  DEFAULT_TIME_ATTACK_DURATION_SECONDS * 1000;
/** Time gained in time attack mode for each eaten food, capped at the selected duration. */
export const TIME_ATTACK_BONUS_MS = 3_000;

/** Convert a Time Attack duration selection to milliseconds. */
export function timeAttackDurationMs(
  seconds: TimeAttackDurationSeconds,
): number {
  return seconds * 1000;
}

export interface TempoPreset {
  initialMs: number;
  stepMs: number;
  minMs: number;
}

export const TEMPO_PRESETS: Record<Tempo, TempoPreset> = {
  slow: { initialMs: 180, stepMs: 2, minMs: 100 },
  normal: { initialMs: 150, stepMs: 2, minMs: 80 },
  fast: { initialMs: 120, stepMs: 2, minMs: 70 },
};

export const DEFAULT_MODE: GameMode = "classic";

/** Avoid catching up a huge amount of time after a tab switch. */
export const MAX_FRAME_MS = 250;

/** Delay before play starts or resumes so the player can get ready. */
export const START_COUNTDOWN_MS = 3_000;

// Rendering
export const DEFAULT_CELL_SIZE = 24;
/** Height of the HUD bar above the board. */
export const HUD_HEIGHT = 32;

export const FOOD_COLOR = "#ef4444";
export const FOOD_CHERRY_COLOR = "#e11d48";
export const FOOD_BANANA_COLOR = "#facc15";
export const FOOD_GRAPE_COLOR = "#a855f7";
export const FOOD_STEM_COLOR = "#78350f";
export const FOOD_LEAF_COLOR = "#84cc16";
export const SNAKE_HEAD_COLOR = "#4ade80";
export const SNAKE_EYE_COLOR = "#0b1120";
export const SNAKE_BODY_COLOR = "#22c55e";
export const BOARD_LIGHT_COLOR = "#111827";
export const BOARD_DARK_COLOR = "#0f172a";
export const HUD_BACKGROUND_COLOR = "#1e293b";
export const HUD_TEXT_COLOR = "#e2e8f0";
export const OVERLAY_BACKGROUND_COLOR = "rgba(2, 6, 23, 0.72)";
export const OVERLAY_TEXT_COLOR = "#f8fafc";

export interface ThemeColors {
  food: string;
  foodCherry: string;
  foodBanana: string;
  foodGrape: string;
  foodStem: string;
  foodLeaf: string;
  snakeHead: string;
  snakeEye: string;
  snakeBody: string;
  boardLight: string;
  boardDark: string;
  hudBackground: string;
  hudText: string;
  overlayBackground: string;
  overlayText: string;
}

export const THEME_COLORS: Record<Theme, ThemeColors> = {
  dark: {
    food: FOOD_COLOR,
    foodCherry: FOOD_CHERRY_COLOR,
    foodBanana: FOOD_BANANA_COLOR,
    foodGrape: FOOD_GRAPE_COLOR,
    foodStem: FOOD_STEM_COLOR,
    foodLeaf: FOOD_LEAF_COLOR,
    snakeHead: SNAKE_HEAD_COLOR,
    snakeEye: SNAKE_EYE_COLOR,
    snakeBody: SNAKE_BODY_COLOR,
    boardLight: BOARD_LIGHT_COLOR,
    boardDark: BOARD_DARK_COLOR,
    hudBackground: HUD_BACKGROUND_COLOR,
    hudText: HUD_TEXT_COLOR,
    overlayBackground: OVERLAY_BACKGROUND_COLOR,
    overlayText: OVERLAY_TEXT_COLOR,
  },
  light: {
    food: "#dc2626",
    foodCherry: "#be123c",
    foodBanana: "#ca8a04",
    foodGrape: "#9333ea",
    foodStem: "#78350f",
    foodLeaf: "#65a30d",
    snakeHead: "#16a34a",
    snakeEye: "#0f172a",
    snakeBody: "#22c55e",
    boardLight: "#e2e8f0",
    boardDark: "#cbd5e1",
    hudBackground: "#f1f5f9",
    hudText: "#0f172a",
    overlayBackground: "rgba(248, 250, 252, 0.82)",
    overlayText: "#0f172a",
  },
  high_contrast: {
    food: "#ff0000",
    foodCherry: "#ff2d95",
    foodBanana: "#ffff00",
    foodGrape: "#ff00ff",
    foodStem: "#ffffff",
    foodLeaf: "#ccff00",
    snakeHead: "#00ffff",
    snakeEye: "#000000",
    snakeBody: "#00ff00",
    boardLight: "#000000",
    boardDark: "#222222",
    hudBackground: "#000000",
    hudText: "#ffffff",
    overlayBackground: "rgba(0, 0, 0, 0.9)",
    overlayText: "#ffffff",
  },
};

// Fonts
export const UI_FONT_FAMILY = "system-ui, sans-serif";
export const HUD_FONT = `16px ${UI_FONT_FAMILY}`;
export const OVERLAY_TITLE_FONT_SIZE = 28;
/** Long translations shrink down to this size so they fit the narrow board. */
export const MIN_OVERLAY_TITLE_FONT_SIZE = 14;
export const OVERLAY_DETAIL_FONT = `16px ${UI_FONT_FAMILY}`;
