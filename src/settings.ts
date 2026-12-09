import type {
  BoardSize,
  GameMode,
  Language,
  Tempo,
  Theme,
  TimeAttackDurationSeconds,
} from "./config";
import {
  DEFAULT_BOARD_SIZE,
  DEFAULT_LANGUAGE,
  DEFAULT_MODE,
  DEFAULT_THEME,
  DEFAULT_TIME_ATTACK_DURATION_SECONDS,
  TIME_ATTACK_DURATIONS,
} from "./config";
import { readItem, writeItem } from "./storage";
import type { StorageLike } from "./storage";

const TEMPO_KEY = "snake.tempo";
const MODE_KEY = "snake.mode";
const TIME_ATTACK_DURATION_KEY = "snake.time-attack-duration";
const BOARD_SIZE_KEY = "snake.board-size";
const LANGUAGE_KEY = "snake.language";
const THEME_KEY = "snake.theme";
const SOUND_KEY = "snake.sound";
const MUSIC_KEY = "snake.music";
const SOUND_VOLUME_KEY = "snake.sound-volume";
const MUSIC_VOLUME_KEY = "snake.music-volume";
const DEFAULT_VOLUME = 100;

export function isTempo(value: string): value is Tempo {
  return value === "slow" || value === "normal" || value === "fast";
}

export function loadTempo(storage: StorageLike): Tempo {
  const raw = readItem(storage, TEMPO_KEY);
  if (raw === null || !isTempo(raw)) {
    return "normal";
  }

  return raw;
}

export function saveTempo(storage: StorageLike, tempo: Tempo): void {
  writeItem(storage, TEMPO_KEY, tempo);
}

export function isMode(value: string): value is GameMode {
  return value === "classic" || value === "endless" || value === "time_attack";
}

export function loadMode(storage: StorageLike): GameMode {
  const raw = readItem(storage, MODE_KEY);
  if (raw === null || !isMode(raw)) {
    return DEFAULT_MODE;
  }

  return raw;
}

export function saveMode(storage: StorageLike, mode: GameMode): void {
  writeItem(storage, MODE_KEY, mode);
}

export function isTimeAttackDuration(
  value: number,
): value is TimeAttackDurationSeconds {
  return TIME_ATTACK_DURATIONS.some((duration) => duration === value);
}

export function loadTimeAttackDuration(
  storage: StorageLike,
): TimeAttackDurationSeconds {
  const raw = readItem(storage, TIME_ATTACK_DURATION_KEY);
  if (raw === null) {
    return DEFAULT_TIME_ATTACK_DURATION_SECONDS;
  }

  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || !isTimeAttackDuration(parsed)) {
    return DEFAULT_TIME_ATTACK_DURATION_SECONDS;
  }

  return parsed;
}

export function saveTimeAttackDuration(
  storage: StorageLike,
  durationSeconds: TimeAttackDurationSeconds,
): void {
  writeItem(storage, TIME_ATTACK_DURATION_KEY, String(durationSeconds));
}

export function isBoardSize(value: string): value is BoardSize {
  return value === "small" || value === "medium" || value === "large";
}

export function loadBoardSize(storage: StorageLike): BoardSize {
  const raw = readItem(storage, BOARD_SIZE_KEY);
  if (raw === null || !isBoardSize(raw)) {
    return DEFAULT_BOARD_SIZE;
  }

  return raw;
}

export function saveBoardSize(storage: StorageLike, boardSize: BoardSize): void {
  writeItem(storage, BOARD_SIZE_KEY, boardSize);
}

export function isLanguage(value: string): value is Language {
  return value === "en" || value === "de";
}

export function loadLanguage(storage: StorageLike): Language {
  const raw = readItem(storage, LANGUAGE_KEY);
  if (raw === null || !isLanguage(raw)) {
    return DEFAULT_LANGUAGE;
  }

  return raw;
}

export function saveLanguage(storage: StorageLike, language: Language): void {
  writeItem(storage, LANGUAGE_KEY, language);
}

export function isTheme(value: string): value is Theme {
  return value === "dark" || value === "light" || value === "high_contrast";
}

export function loadTheme(storage: StorageLike): Theme {
  const raw = readItem(storage, THEME_KEY);
  if (raw === null || !isTheme(raw)) {
    return DEFAULT_THEME;
  }

  return raw;
}

export function saveTheme(storage: StorageLike, theme: Theme): void {
  writeItem(storage, THEME_KEY, theme);
}

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) {
    return DEFAULT_VOLUME;
  }

  const rounded = Math.round(value);
  if (rounded <= 0) {
    return 0;
  }
  if (rounded >= 100) {
    return 100;
  }
  return rounded;
}

function loadVolume(
  storage: StorageLike,
  volumeKey: string,
  legacyEnabledKey: string,
): number {
  const rawVolume = readItem(storage, volumeKey);
  if (rawVolume !== null) {
    const parsed = Number(rawVolume);
    if (Number.isFinite(parsed)) {
      return clampVolume(parsed);
    }
    // Broken values fall back to the default volume.
    return DEFAULT_VOLUME;
  }

  const legacy = readItem(storage, legacyEnabledKey);
  if (legacy === "off") {
    return 0;
  }

  // "on", missing, or unknown values keep the default volume.
  return DEFAULT_VOLUME;
}

function saveVolume(
  storage: StorageLike,
  volumeKey: string,
  legacyEnabledKey: string,
  volume: number,
): void {
  // The numeric volume replaces the old on/off setting.
  writeItem(storage, volumeKey, String(clampVolume(volume)));
  writeItem(storage, legacyEnabledKey, clampVolume(volume) === 0 ? "off" : "on");
}

export function loadSoundVolume(storage: StorageLike): number {
  return loadVolume(storage, SOUND_VOLUME_KEY, SOUND_KEY);
}

export function saveSoundVolume(storage: StorageLike, volume: number): void {
  saveVolume(storage, SOUND_VOLUME_KEY, SOUND_KEY, volume);
}

export function loadMusicVolume(storage: StorageLike): number {
  return loadVolume(storage, MUSIC_VOLUME_KEY, MUSIC_KEY);
}

export function saveMusicVolume(storage: StorageLike, volume: number): void {
  saveVolume(storage, MUSIC_VOLUME_KEY, MUSIC_KEY, volume);
}
