import React, { useEffect, useState } from 'react';
import {
  Award,
  Check,
  Clock,
  Flame,
  Heart,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { ACHIEVEMENT_BADGES } from '../data/badges';
import {
  BadgeId,
  ChallengeQuestion,
  ChallengeStatus,
  LeaderboardEntry,
  RescuePhase,
} from '../types';
import { challengeStars } from '../game/challenge';
import { qualifiesForTop5 } from '../utils/leaderboard';
import { BuoyAimMeter } from './BuoyAimMeter';
import { LeaderboardList } from './LeaderboardModal';

export interface ChallengeFeedback {
  type: 'correct' | 'wrong' | 'timeout';
  message: string;
}

interface QuickChallengeOverlayProps {
  status: ChallengeStatus;
  currentQuestion: ChallengeQuestion | null;
  questionIndex: number;
  totalQuestions: number;
  timeLeft: number;
  questionDuration: number;
  score: number;
  streak: number;
  lives: number;
  maxLives: number;
  correctCount: number;
  avgReflexSec: number;
  feedback: ChallengeFeedback | null;
  rescuePhase: RescuePhase;
  lastRescueMissDirection: 'short' | 'far' | null;
  leaderboardEntries: LeaderboardEntry[];
  defaultPlayerName: string;
  savedRecordId: string | null;
  savedRank: number | null;
  newlyUnlockedBadgeIds?: BadgeId[];
  /** Cá Voi Xanh đang đọc câu hỏi (đồng hồ tạm dừng). */
  isPromptSpeaking: boolean;
  onReplayPrompt: () => void;
  onChallengeRescueThrow: (aimValue: number) => void;
  onSaveRecord: (playerName: string) => void;
  onRestart: () => void;
  onExit: () => void;
}

export const QuickChallengeOverlay: React.FC<QuickChallengeOverlayProps> = ({
  status,
  currentQuestion,
  questionIndex,
  totalQuestions,
  timeLeft,
  questionDuration,
  score,
  streak,
  lives,
  maxLives,
  correctCount,
  avgReflexSec,
  feedback,
  rescuePhase,
  lastRescueMissDirection,
  leaderboardEntries,
  defaultPlayerName,
  savedRecordId,
  savedRank,
  newlyUnlockedBadgeIds = [],
  isPromptSpeaking,
  onReplayPrompt,
  onChallengeRescueThrow,
  onSaveRecord,
  onRestart,
  onExit,
}) => {
  const [playerNameInput, setPlayerNameInput] =
    useState<string>(defaultPlayerName);

  useEffect(() => {
    if (status === 'summary') {
      setPlayerNameInput(defaultPlayerName);
    }
  }, [status, defaultPlayerName]);

  if (status === 'idle') return null;

  if (status === 'playing' && currentQuestion) {
    const isRescueThrowRound = currentQuestion.kind === 'rescue-throw';
    const pct = Math.max(0, Math.min(100, (timeLeft / questionDuration) * 100));
    const isUrgent = timeLeft <= 2.8;
    const barColor =
      pct > 50
        ? 'bg-emerald-500'
        : pct > 28
        ? 'bg-amber-400'
        : 'bg-rose-500';

    return (
      <div className="pointer-events-none fixed inset-x-0 top-[calc(max(0.5rem,env(safe-area-inset-top))+54px)] z-20 flex justify-center px-2.5 sm:top-[76px] sm:px-3 xl:top-3.5">
        <div
          className={`pointer-events-auto w-full max-w-[560px] rounded-2xl border-2 px-3 py-2.5 text-[#0c2d48] shadow-[0_14px_34px_rgba(180,83,9,0.22)] sm:px-4 sm:py-3 ${
            isRescueThrowRound
              ? 'border-orange-400 bg-[#fff7ed]/96'
              : 'border-amber-400 bg-[#fffdf5]/96'
          }`}
        >
          {/* Top metadata, hearts & countdown strip */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold">
              <span className="inline-flex items-center gap-1 text-amber-700">
                <Zap className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                <span className="font-mono-num">
                  {isRescueThrowRound
                    ? `Chung kết ${questionIndex + 1}/${totalQuestions}`
                    : `Câu ${questionIndex + 1}/${totalQuestions}`}
                </span>
              </span>
              <span aria-hidden="true" className="text-amber-300">
                ·
              </span>
              {/* Survival Hearts (Lives) */}
              <span
                className="inline-flex items-center gap-0.5"
                aria-label={`Còn ${lives} trên ${maxLives} tim sinh tồn`}
              >
                {Array.from({ length: maxLives }).map((_, idx) => (
                  <Heart
                    key={idx}
                    className={`h-3.5 w-3.5 ${
                      idx < lives
                        ? 'fill-rose-500 text-rose-500'
                        : 'fill-slate-200 text-slate-300'
                    }`}
                  />
                ))}
              </span>
              <span aria-hidden="true" className="text-amber-300">
                ·
              </span>
              <span className="font-mono-num text-[#0369a1]">
                {score} điểm
              </span>
              {streak >= 2 && (
                <>
                  <span aria-hidden="true" className="text-amber-300">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-orange-600">
                    <Flame className="h-3.5 w-3.5 fill-orange-400 text-orange-500" />
                    <span>x{streak}</span>
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span
                className={`font-mono-num inline-flex items-center gap-1 text-xs font-bold ${
                  isUrgent ? 'text-rose-600' : 'text-sky-800'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>{timeLeft.toFixed(1)}s</span>
              </span>
              <button
                type="button"
                onClick={onExit}
                aria-label="Thoát thử thách nhanh"
                className="btn-tactile flex h-8 w-8 items-center justify-center rounded-lg border border-amber-200 bg-white text-slate-600 hover:bg-amber-50 hover:text-slate-900 sm:h-7 sm:w-7"
              >
                <X className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              </button>
            </div>
          </div>

          {/* Smooth countdown progress bar */}
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-amber-100">
            <div
              className={`h-full rounded-full transition-[width] duration-100 ease-linear ${barColor}`}
              style={{ width: `${pct}%` }}
            />
          </div>

          {/* Câu hỏi: đọc to, có nút nghe lại */}
          <div className="mt-2 flex items-start gap-2">
            <button
              type="button"
              onClick={onReplayPrompt}
              aria-label="Nghe lại câu hỏi"
              className={`btn-tactile flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-b-[4px] ${
                isPromptSpeaking
                  ? 'animate-pulse border-emerald-700 bg-emerald-500 text-white'
                  : 'border-[#0369a1] bg-[#0284c7] text-white hover:bg-[#0369a1]'
              }`}
            >
              <Volume2 className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="font-kid-display text-base font-bold leading-snug text-[#082f49] sm:text-lg">
                {currentQuestion.prompt}
              </p>
              {isPromptSpeaking && (
                <p className="text-[11px] font-semibold text-emerald-700">
                  Cá Voi Xanh đang đọc câu hỏi, đồng hồ chờ con nghe xong...
                </p>
              )}
            </div>
          </div>

          {/* Climax Buoy-Aiming Mini-Game for Final Rescue Round */}
          {isRescueThrowRound && (
            <div className="mt-2.5 rounded-xl border border-orange-200 bg-white/90 p-2.5">
              <BuoyAimMeter
                rescuePhase={rescuePhase}
                targetHalfWidth={0.1}
                oscillationSpeed={3.25}
                lastMissDirection={lastRescueMissDirection}
                compact
                onThrow={onChallengeRescueThrow}
              />
            </div>
          )}

          {/* Instant reflex feedback or gentle helper cue */}
          {feedback ? (
            <div
              role="status"
              aria-live="polite"
              className={`mt-2 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                feedback.type === 'correct'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : feedback.type === 'wrong'
                  ? 'border-rose-300 bg-rose-50 text-rose-800'
                  : 'border-amber-300 bg-amber-50 text-amber-900'
              }`}
            >
              {feedback.message}
            </div>
          ) : !isRescueThrowRound ? (
            <div className="mt-1.5 text-[11px] font-medium text-sky-700">
              Chạm vào đúng nhãn có hình trên bạn bơi nhé! Chạm sai mất 1 tim.
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  // Summary celebration modal card + Top 5 Reflex Leaderboard
  const starCount = challengeStars(correctCount, totalQuestions);

  const rankTitle =
    starCount === 3
      ? 'Siêu Anh Hùng Cá Voi Xanh!'
      : starCount === 2
      ? 'Chiến Binh An Toàn Nước!'
      : 'Tập Sự Sinh Tồn Rất Cố Gắng!';

  const canRecord = correctCount > 0 && avgReflexSec > 0;
  const isTop5Candidate =
    canRecord &&
    !savedRecordId &&
    qualifiesForTop5(leaderboardEntries, avgReflexSec, correctCount, score);

  const handleSubmitRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canRecord || savedRecordId) return;
    onSaveRecord(playerNameInput);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-[#082f49]/45 p-0 sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-label="Kết quả Thử thách nhanh"
        className="max-h-[88dvh] w-full max-w-[460px] overflow-y-auto rounded-t-3xl border-2 border-b-0 border-amber-400 bg-[#f8fdff] px-4 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-[#0c2d48] shadow-[0_20px_50px_rgba(8,47,73,0.35)] sm:rounded-3xl sm:border-b-2 sm:p-5"
      >
        <div className="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-sky-200 sm:hidden" />
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border-b-[4px] border-amber-600 bg-amber-400 text-amber-950 shadow-sm">
          <Trophy className="h-6 w-6" />
        </div>

        {/* 1-3 Golden Stars */}
        <div className="mt-2.5 flex items-center justify-center gap-1.5">
          {[1, 2, 3].map((n) => (
            <Star
              key={n}
              className={`h-6 w-6 ${
                n <= starCount
                  ? 'fill-amber-400 text-amber-500'
                  : 'fill-slate-200 text-slate-300'
              }`}
            />
          ))}
        </div>

        <h2 className="font-kid-display mt-1.5 text-xl font-extrabold text-[#082f49] sm:text-2xl">
          {rankTitle}
        </h2>
        <p className="mt-0.5 text-xs font-medium text-slate-600">
          Con vừa hoàn thành bài kiểm tra phản xạ kỹ năng bơi sinh tồn!
        </p>

        {/* Clean 3-stat readout strip */}
        <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-2xl border border-sky-200 bg-white p-2.5">
          <div>
            <div className="text-[11px] font-medium text-slate-500">
              Điểm số
            </div>
            <div className="font-mono-num mt-0.5 text-base font-bold text-[#0284c7] sm:text-lg">
              {score}
            </div>
          </div>
          <div className="border-x border-sky-100">
            <div className="text-[11px] font-medium text-slate-500">
              Chính xác
            </div>
            <div className="font-mono-num mt-0.5 text-base font-bold text-emerald-600 sm:text-lg">
              {correctCount}/{totalQuestions}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">
              Phản xạ TB
            </div>
            <div className="font-mono-num mt-0.5 text-base font-bold text-amber-600 sm:text-lg">
              {avgReflexSec > 0 ? `${avgReflexSec.toFixed(2)}s` : '—'}
            </div>
          </div>
        </div>

        {/* Newly unlocked achievement badges from this run */}
        {newlyUnlockedBadgeIds.length > 0 && (
          <div className="mt-3 rounded-2xl border-2 border-emerald-300 bg-emerald-50 px-3 py-2 text-left">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800">
              <Award className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>Chúc mừng! Con vừa mở khóa Huy hiệu thành tựu mới:</span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {newlyUnlockedBadgeIds.map((bid) => {
                const def = ACHIEVEMENT_BADGES.find((b) => b.id === bid);
                if (!def) return null;
                return (
                  <span
                    key={bid}
                    className={`font-kid-display inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-bold text-white ${def.accentBg} ${def.accentBorder}`}
                  >
                    <Award className="h-3 w-3" />
                    <span>{def.title}</span>
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Record Entry Form / Saved Status */}
        {canRecord && !savedRecordId && (
          <form
            onSubmit={handleSubmitRecord}
            className="mt-3.5 rounded-2xl border-2 border-amber-300 bg-[#fffbeb] p-3 text-left"
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
              <Sparkles className="h-4 w-4 shrink-0 text-amber-500" />
              <span>
                {isTop5Candidate
                  ? 'Kỷ lục Top 5 mới! Ghi tên con lên Bảng thành tích nhé:'
                  : 'Ghi tên con để so tài trên Bảng thành tích:'}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <input
                type="text"
                maxLength={24}
                value={playerNameInput}
                onChange={(e) => setPlayerNameInput(e.target.value)}
                placeholder="Tên của con (VD: Minh Anh)..."
                aria-label="Nhập tên để lưu vào bảng thành tích"
                className="min-w-0 flex-1 rounded-xl border-2 border-amber-200 bg-white px-3 py-2 text-[16px] font-semibold text-[#082f49] placeholder:font-normal placeholder:text-slate-400 focus:border-[#0284c7] focus:outline-none sm:py-1.5 sm:text-xs"
              />
              <button
                type="submit"
                className="btn-tactile font-kid-display flex min-h-[42px] items-center gap-1 rounded-xl border-2 border-b-[3px] border-emerald-700 bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-600 whitespace-nowrap shrink-0 sm:min-h-0"
              >
                <Check className="h-3.5 w-3.5 stroke-[3]" />
                <span>Lưu kỷ lục</span>
              </button>
            </div>
          </form>
        )}

        {savedRecordId && (
          <div
            role="status"
            aria-live="polite"
            className={`mt-3.5 flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold ${
              savedRank !== null
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-sky-200 bg-sky-50 text-sky-900'
            }`}
          >
            <Trophy className="h-4 w-4 shrink-0 text-amber-500" />
            <span>
              {savedRank !== null
                ? `Tuyệt vời! Con đang đứng Hạng #${savedRank} trong Top 5 nhanh nhất!`
                : 'Đã ghi nhận! Thử tăng tốc thêm chút nữa để vào Top 5 nhé!'}
            </span>
          </div>
        )}

        {!canRecord && (
          <div className="mt-3.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-medium text-sky-900">
            Cố lên! Hãy trả lời đúng ít nhất 1 câu để ghi danh tốc độ phản xạ
            lên Bảng thành tích nhé!
          </div>
        )}

        {/* Live Top 5 Leaderboard preview right inside summary */}
        {leaderboardEntries.length > 0 && (
          <div className="mt-3.5 text-left">
            <div className="mb-1.5 flex items-center justify-between px-0.5">
              <span className="font-kid-display text-xs font-bold text-[#0369a1]">
                Bảng thành tích Top 5 (Phản xạ nhanh nhất)
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                Lưu trên máy
              </span>
            </div>
            <LeaderboardList
              entries={leaderboardEntries}
              highlightedId={savedRecordId}
              compact
            />
          </div>
        )}

        {/* Action buttons */}
        <div className="mt-4 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onExit}
            className="btn-tactile min-h-[44px] rounded-xl border-2 border-b-[3px] border-sky-200 bg-white px-4 py-2 text-xs font-semibold text-sky-900 hover:bg-sky-50 whitespace-nowrap shrink-0 sm:min-h-0"
          >
            Về mô phỏng
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="btn-tactile font-kid-display flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-b-[4px] border-[#c2410c] bg-[#f97316] px-5 py-2 text-sm font-bold text-white hover:bg-[#ea580c] whitespace-nowrap shrink-0 sm:min-h-0 sm:flex-initial"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Chơi lại thử thách</span>
          </button>
        </div>
      </div>
    </div>
  );
};

