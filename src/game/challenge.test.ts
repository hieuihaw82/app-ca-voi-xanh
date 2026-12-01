import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildChallengeDeck,
  CHALLENGE_ROUND_COUNT,
  challengeStars,
  FINAL_ROUND_TIME_LIMIT,
  HOTSPOT_TIME_LIMITS,
  roundTurbulence,
  scoreHotspotAnswer,
  scoreRescueHit,
  shuffle,
} from './challenge.ts';

function seededRandom(seed: number): () => number {
  let x = seed;
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296;
    return x / 4294967296;
  };
}

describe('Bộ câu hỏi Thử thách nhanh', () => {
  it('có 5 câu chạm nhãn và 1 vòng cuối ném phao', () => {
    const deck = buildChallengeDeck(seededRandom(1));
    assert.equal(deck.length, CHALLENGE_ROUND_COUNT);
    assert.ok(deck.slice(0, -1).every((q) => q.kind === 'hotspot'));
    assert.equal(deck.at(-1)?.kind, 'rescue-throw');
    assert.equal(deck.at(-1)?.timeLimitSec, FINAL_ROUND_TIME_LIMIT);
  });

  it('không lặp câu hỏi trong một lượt', () => {
    for (let seed = 1; seed < 30; seed++) {
      const ids = buildChallengeDeck(seededRandom(seed)).map((q) => q.id);
      assert.equal(new Set(ids).size, ids.length);
    }
  });

  it('thời gian giảm dần nhưng vẫn đủ lâu cho trẻ nhỏ (≥ 8 giây)', () => {
    const deck = buildChallengeDeck(seededRandom(7));
    const limits = deck.slice(0, -1).map((q) => q.timeLimitSec!);
    assert.deepEqual(limits, HOTSPOT_TIME_LIMITS);
    assert.ok(limits.every((t) => t >= 8));
  });

  it('xáo trộn không làm mất hay thêm phần tử', () => {
    const items = [1, 2, 3, 4, 5, 6];
    assert.deepEqual([...shuffle(items, seededRandom(3))].sort(), items);
  });

  it('sóng mạnh dần qua từng câu, vòng cuối mạnh nhất', () => {
    const deck = buildChallengeDeck(seededRandom(2));
    const waves = deck.map((q, i) => roundTurbulence(q, i));
    for (let i = 1; i < waves.length; i++) assert.ok(waves[i] >= waves[i - 1]);
  });
});

describe('Tính điểm', () => {
  it('trả lời nhanh và đúng liên tiếp được thưởng thêm', () => {
    assert.equal(scoreHotspotAnswer(0, 1), 100);
    assert.equal(scoreHotspotAnswer(5, 1), 170);
    assert.equal(scoreHotspotAnswer(5, 3), 210);
    assert.equal(scoreHotspotAnswer(-2, 1), 100);
  });

  it('ném trúng ngay lần đầu được thưởng nhiều hơn', () => {
    assert.ok(scoreRescueHit(4, 0) > scoreRescueHit(4, 2));
    assert.equal(scoreRescueHit(0, 0), 300);
  });

  it('số sao theo số câu đúng', () => {
    assert.equal(challengeStars(6, 6), 3);
    assert.equal(challengeStars(4, 6), 2);
    assert.equal(challengeStars(1, 6), 1);
    assert.equal(challengeStars(0, 0), 1);
  });
});
