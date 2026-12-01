import { CHALLENGE_QUESTIONS } from '../data/education';
import { FINAL_RESCUE_PROMPT } from '../data/voiceLines';
import { ChallengeQuestion } from '../types';

/**
 * Luật chơi của Thử thách nhanh, tách khỏi giao diện để dễ kiểm thử.
 *
 * Thời gian mỗi câu dành cho trẻ tiểu học: đồng hồ chỉ chạy sau khi
 * Cá Voi Xanh đọc xong câu hỏi, và giảm dần nhẹ nhàng qua từng câu.
 */

export const CHALLENGE_HOTSPOT_COUNT = 5;
export const CHALLENGE_ROUND_COUNT = CHALLENGE_HOTSPOT_COUNT + 1;
export const MAX_CHALLENGE_LIVES = 3;
export const HOTSPOT_TIME_LIMITS = [12, 11, 10, 9, 8];
export const FINAL_ROUND_TIME_LIMIT = 15;
export const ROUND_TURBULENCE = [0.25, 0.35, 0.45, 0.55, 0.65];
export const FINAL_ROUND_TURBULENCE = 0.65;

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const pool = [...items];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

export function buildChallengeDeck(
  random: () => number = Math.random,
  questions: readonly ChallengeQuestion[] = CHALLENGE_QUESTIONS
): ChallengeQuestion[] {
  const hotspotRounds = shuffle(questions, random)
    .slice(0, CHALLENGE_HOTSPOT_COUNT)
    .map((q, idx) => ({
      ...q,
      kind: 'hotspot' as const,
      timeLimitSec: HOTSPOT_TIME_LIMITS[idx] ?? HOTSPOT_TIME_LIMITS.at(-1),
    }));

  const finalRound: ChallengeQuestion = {
    id: 'q-final-rescue-throw',
    kind: 'rescue-throw',
    mode: 'indirect-rescue',
    recommendedCamera: 'overview',
    targetHotspotId: 'ir-buoy',
    prompt: FINAL_RESCUE_PROMPT,
    hint: 'Chờ kim vào vùng xanh lá ở giữa!',
    timeLimitSec: FINAL_ROUND_TIME_LIMIT,
  };

  return [...hotspotRounds, finalRound];
}

export function roundTurbulence(q: ChallengeQuestion, roundIndex: number): number {
  if (q.kind === 'rescue-throw') return FINAL_ROUND_TURBULENCE;
  return ROUND_TURBULENCE[roundIndex] ?? ROUND_TURBULENCE.at(-1)!;
}

/** Điểm khi chạm đúng bộ phận: 100 + thưởng nhanh + thưởng chuỗi đúng liên tiếp. */
export function scoreHotspotAnswer(timeLeftSec: number, nextStreak: number): number {
  const speedBonus = Math.round(Math.max(0, timeLeftSec) * 14);
  const streakBonus = nextStreak >= 2 ? (nextStreak - 1) * 20 : 0;
  return 100 + speedBonus + streakBonus;
}

/** Điểm khi ném phao trúng ở vòng cuối. */
export function scoreRescueHit(timeLeftSec: number, missedAttempts: number): number {
  const speedBonus = Math.round(Math.max(0, timeLeftSec) * 12);
  const firstTryBonus = missedAttempts === 0 ? 150 : 50;
  return 150 + speedBonus + firstTryBonus;
}

/** Số sao (1–3) cuối thử thách. */
export function challengeStars(correctCount: number, totalQuestions: number): 1 | 2 | 3 {
  if (totalQuestions <= 0) return 1;
  if (correctCount >= totalQuestions) return 3;
  if (correctCount >= Math.ceil(totalQuestions * 0.65)) return 2;
  return 1;
}
