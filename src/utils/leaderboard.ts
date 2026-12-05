import { LeaderboardEntry } from '../types';
import { STORAGE_KEYS } from './storageKeys';

const LEADERBOARD_STORAGE_KEY = STORAGE_KEYS.leaderboard;
const LAST_PLAYER_NAME_KEY = STORAGE_KEYS.lastPlayerName;
export const MAX_LEADERBOARD_ENTRIES = 5;

function compareEntries(a: LeaderboardEntry, b: LeaderboardEntry): number {
  // Primary: fastest (lowest) average reflex time
  const timeDiff = a.avgReflexSec - b.avgReflexSec;
  if (Math.abs(timeDiff) > 0.005) return timeDiff;
  // Tie-breaker 1: higher correct count
  if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
  // Tie-breaker 2: higher score
  if (b.score !== a.score) return b.score - a.score;
  // Tie-breaker 3: newer achievement first
  return b.achievedAt - a.achievedAt;
}

function isValidEntry(value: unknown): value is LeaderboardEntry {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    v.id.length > 0 &&
    typeof v.playerName === 'string' &&
    v.playerName.trim().length > 0 &&
    typeof v.avgReflexSec === 'number' &&
    Number.isFinite(v.avgReflexSec) &&
    v.avgReflexSec > 0 &&
    typeof v.score === 'number' &&
    Number.isFinite(v.score) &&
    v.score >= 0 &&
    typeof v.correctCount === 'number' &&
    Number.isFinite(v.correctCount) &&
    v.correctCount >= 0 &&
    typeof v.totalQuestions === 'number' &&
    Number.isFinite(v.totalQuestions) &&
    v.totalQuestions > 0 &&
    typeof v.achievedAt === 'number' &&
    Number.isFinite(v.achievedAt)
  );
}

export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = window.localStorage.getItem(LEADERBOARD_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isValidEntry)
      .sort(compareEntries)
      .slice(0, MAX_LEADERBOARD_ENTRIES);
  } catch {
    return [];
  }
}

export function loadLastPlayerName(): string {
  try {
    const raw = window.localStorage.getItem(LAST_PLAYER_NAME_KEY);
    return raw ? raw.trim().slice(0, 24) : '';
  } catch {
    return '';
  }
}

export function qualifiesForTop5(
  entries: LeaderboardEntry[],
  avgReflexSec: number,
  correctCount: number,
  score: number
): boolean {
  if (correctCount <= 0 || !Number.isFinite(avgReflexSec) || avgReflexSec <= 0) {
    return false;
  }
  if (entries.length < MAX_LEADERBOARD_ENTRIES) {
    return true;
  }
  const slowest = entries[entries.length - 1];
  if (!slowest) return true;
  if (avgReflexSec < slowest.avgReflexSec - 0.005) return true;
  if (Math.abs(avgReflexSec - slowest.avgReflexSec) <= 0.005) {
    if (correctCount > slowest.correctCount) return true;
    if (correctCount === slowest.correctCount && score > slowest.score) {
      return true;
    }
  }
  return false;
}

export interface SaveLeaderboardInput {
  playerName: string;
  avgReflexSec: number;
  score: number;
  correctCount: number;
  totalQuestions: number;
}

export interface SaveLeaderboardResult {
  entries: LeaderboardEntry[];
  savedEntry: LeaderboardEntry;
  rank: number | null; // 1..5 if included in Top 5, otherwise null
}

export function saveLeaderboardEntry(
  input: SaveLeaderboardInput
): SaveLeaderboardResult {
  const cleanName =
    input.playerName.replace(/\s+/g, ' ').trim().slice(0, 24) || 'Cá Voi Nhỏ';

  const roundedReflex = Number(Math.max(0.1, input.avgReflexSec).toFixed(2));
  const savedEntry: LeaderboardEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    playerName: cleanName,
    avgReflexSec: roundedReflex,
    score: Math.max(0, Math.round(input.score)),
    correctCount: Math.max(0, Math.round(input.correctCount)),
    totalQuestions: Math.max(1, Math.round(input.totalQuestions)),
    achievedAt: Date.now(),
  };

  const current = loadLeaderboard();
  const nextTop = [...current, savedEntry]
    .sort(compareEntries)
    .slice(0, MAX_LEADERBOARD_ENTRIES);

  const idx = nextTop.findIndex((item) => item.id === savedEntry.id);

  try {
    window.localStorage.setItem(
      LEADERBOARD_STORAGE_KEY,
      JSON.stringify(nextTop)
    );
    window.localStorage.setItem(LAST_PLAYER_NAME_KEY, cleanName);
  } catch {
    // Ignore quota/private-mode storage exceptions gracefully
  }

  return {
    entries: nextTop,
    savedEntry,
    rank: idx >= 0 ? idx + 1 : null,
  };
}

export function clearLeaderboard(): LeaderboardEntry[] {
  try {
    window.localStorage.removeItem(LEADERBOARD_STORAGE_KEY);
  } catch {
    // Ignore storage exceptions
  }
  return [];
}

export function formatRecordDate(timestamp: number): string {
  try {
    const d = new Date(timestamp);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const mins = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${month} · ${hours}:${mins}`;
  } catch {
    return '';
  }
}
