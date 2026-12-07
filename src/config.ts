// Board / rules
export const BOARD_WIDTH = 20;
export const BOARD_HEIGHT = 20;
export const DEFAULT_INITIAL_LENGTH = 3;
/** Upper limit for queued direction changes so inputs cannot pile up forever. */
export const MAX_PENDING_DIRECTIONS = 2;

// Language
export type Language = "en" | "de";
export const DEFAULT_LANGUAGE: Language = "en";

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

/** Starting countdown for time attack mode: score as much as possible before it ends. */
export const TIME_ATTACK_DURATION_MS = 60_000;
/** Max time the food bonus can bank up to, so the countdown can grow past the start. */
export const TIME_ATTACK_MAX_MS = 90_000;
/** Time gained in time attack mode for each eaten food, capped at the max duration. */
export const TIME_ATTACK_BONUS_MS = 3_000;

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

// Fonts
export const UI_FONT_FAMILY = "system-ui, sans-serif";
export const HUD_FONT = `16px ${UI_FONT_FAMILY}`;
export const OVERLAY_TITLE_FONT_SIZE = 28;
/** Long translations shrink down to this size so they fit the narrow board. */
export const MIN_OVERLAY_TITLE_FONT_SIZE = 14;
export const OVERLAY_DETAIL_FONT = `16px ${UI_FONT_FAMILY}`;
