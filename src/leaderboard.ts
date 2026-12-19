import { DEFAULT_LANGUAGE, MAX_PLAYER_NAME_LENGTH, MAX_SCORES } from "./config";
import type { Language } from "./config";
import {
  loadScores as loadLocalScores,
  recordScore as recordLocalScore,
  resetHighscore as resetLocalScores,
} from "./highscore";
import type { ScoreEntry } from "./highscore";
import { normalizePlayerName } from "./player-name";
import type { StorageLike } from "./storage";

interface LeaderboardConfig {
  url: string;
  anonKey: string;
}

interface LeaderboardRow {
  name?: unknown;
  score?: unknown;
}

export interface LeaderboardResult {
  scores: ScoreEntry[];
  global: boolean;
  error: boolean;
}

const REQUEST_TIMEOUT_MS = 5000;

function readConfig(): LeaderboardConfig | null {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return null;
  }
  return { url: url.replace(/\/$/, ""), anonKey };
}

export function isGlobalLeaderboardEnabled(): boolean {
  return readConfig() !== null;
}

function isValidScore(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function parseRow(row: unknown): ScoreEntry | null {
  if (typeof row !== "object" || row === null) {
    return null;
  }
  const value = row as LeaderboardRow;
  if (typeof value.name !== "string" || !isValidScore(value.score) || value.score <= 0) {
    return null;
  }
  return { name: normalizePlayerName(value.name), score: value.score };
}

function sortEntries(entries: ScoreEntry[]): ScoreEntry[] {
  return [...entries].sort((a, b) => b.score - a.score).slice(0, MAX_SCORES);
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timeout);
  }
}

async function loadRemoteScores(config: LeaderboardConfig): Promise<ScoreEntry[]> {
  const url = `${config.url}/rest/v1/scores?select=name,score&order=score.desc,created_at.asc&limit=${MAX_SCORES}`;
  const response = await fetchWithTimeout(url, {
    method: "GET",
    headers: {
      apikey: config.anonKey,
      Authorization: `Bearer ${config.anonKey}`,
    },
  });
  if (!response.ok) {
    throw new Error(`Leaderboard request failed: ${response.status}`);
  }
  const data: unknown = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("Leaderboard response was not an array.");
  }
  return sortEntries(
    data
      .map((row) => parseRow(row))
      .filter((entry): entry is ScoreEntry => entry !== null),
  );
}

async function insertRemoteScore(
  config: LeaderboardConfig,
  entry: ScoreEntry,
): Promise<void> {
  const url = `${config.url}/rest/v1/scores`;
  const response = await fetchWithTimeout(url, {
    method: "POST",
    headers: {
      apikey: config.anonKey,
      Authorization: `Bearer ${config.anonKey}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({
      name: entry.name.slice(0, MAX_PLAYER_NAME_LENGTH),
      score: entry.score,
    }),
  });
  if (!response.ok) {
    throw new Error(`Leaderboard insert failed: ${response.status}`);
  }
}

export async function loadScores(storage: StorageLike): Promise<LeaderboardResult> {
  const config = readConfig();
  if (config === null) {
    return { scores: loadLocalScores(storage), global: false, error: false };
  }
  try {
    return { scores: await loadRemoteScores(config), global: true, error: false };
  } catch {
    return { scores: loadLocalScores(storage), global: true, error: true };
  }
}

export async function recordScore(
  storage: StorageLike,
  name: string,
  score: number,
  language: Language = DEFAULT_LANGUAGE,
): Promise<LeaderboardResult> {
  // Always keep a local copy as fallback/offline history.
  const localScores = recordLocalScore(storage, name, score, language);
  const config = readConfig();
  if (config === null) {
    return { scores: localScores, global: false, error: false };
  }

  const entry: ScoreEntry = {
    name: normalizePlayerName(name, language),
    score,
  };
  if (!Number.isInteger(score) || score <= 0) {
    return { scores: localScores, global: true, error: false };
  }

  try {
    await insertRemoteScore(config, entry);
    return { scores: await loadRemoteScores(config), global: true, error: false };
  } catch {
    return { scores: localScores, global: true, error: true };
  }
}

export function resetLocalHighscore(storage: StorageLike): void {
  resetLocalScores(storage);
}
