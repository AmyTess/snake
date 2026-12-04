// Spielfeld / Regeln
export const BOARD_WIDTH = 20;
export const BOARD_HEIGHT = 20;
export const DEFAULT_INITIAL_LENGTH = 3;
/** Obergrenze für geplante Richtungswechsel, damit Eingaben nicht beliebig stauen. */
export const MAX_PENDING_DIRECTIONS = 2;

// Bestenliste
export const MAX_SCORES = 5;
export const DEFAULT_PLAYER_NAME = "Spieler";
export const MAX_PLAYER_NAME_LENGTH = 12;

// Tick
export type Tempo = "slow" | "normal" | "fast";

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

/** Nach Tab-Wechsel keine riesige Zeit aufholen. */
export const MAX_FRAME_MS = 250;

// Darstellung
export const DEFAULT_CELL_SIZE = 24;
/** Höhe der HUD-Leiste über dem Spielfeld. */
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

// Schrift
export const HUD_FONT = "16px system-ui, sans-serif";
export const OVERLAY_TITLE_FONT = "bold 28px system-ui, sans-serif";
export const OVERLAY_DETAIL_FONT = "16px system-ui, sans-serif";
