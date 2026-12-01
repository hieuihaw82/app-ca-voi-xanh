import React, { useState } from 'react';
import {
  Clock,
  Crown,
  Medal,
  Trash2,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { LeaderboardEntry } from '../types';
import { formatRecordDate } from '../utils/leaderboard';

interface LeaderboardListProps {
  entries: LeaderboardEntry[];
  highlightedId?: string | null;
  compact?: boolean;
}

export const LeaderboardList: React.FC<LeaderboardListProps> = ({
  entries,
  highlightedId = null,
  compact = false,
}) => {
  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-sky-300 bg-white/85 px-4 py-5 text-center">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-[#0284c7]">
          <Trophy className="h-5 w-5" />
        </div>
        <p className="font-kid-display mt-2 text-sm font-bold text-[#082f49]">
          Chưa có kỷ lục nào trên máy này!
        </p>
        <p className="mt-1 text-xs text-slate-600">
          Hoàn thành một lượt Thử thách nhanh để ghi tên vào Top 5 bạn nhỏ phản
          xạ nhanh nhất nhé!
        </p>
      </div>
    );
  }

  return (
    <ol
      aria-label="Danh sách top 5 người chơi phản xạ nhanh nhất"
      className={compact ? 'space-y-1.5 text-left' : 'space-y-2 text-left'}
    >
      {entries.map((entry, idx) => {
        const rank = idx + 1;
        const isHighlighted = highlightedId === entry.id;

        let rankBadgeStyle = 'bg-sky-100 text-sky-800 border-sky-200';
        if (rank === 1) {
          rankBadgeStyle = 'bg-amber-400 text-amber-950 border-amber-500';
        } else if (rank === 2) {
          rankBadgeStyle = 'bg-slate-200 text-slate-800 border-slate-300';
        } else if (rank === 3) {
          rankBadgeStyle = 'bg-orange-200 text-orange-900 border-orange-300';
        }

        return (
          <li
            key={entry.id}
            className={`flex items-center justify-between gap-2.5 rounded-xl border-2 px-3 ${
              compact ? 'py-1.5' : 'py-2'
            } ${
              isHighlighted
                ? 'border-amber-400 bg-[#fffbeb] shadow-sm'
                : rank === 1
                ? 'border-amber-200 bg-white'
                : 'border-sky-100 bg-white'
            }`}
          >
            {/* Rank badge + player name */}
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={`font-mono-num flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-extrabold ${rankBadgeStyle}`}
                aria-label={`Hạng ${rank}`}
              >
                {rank === 1 ? (
                  <Crown className="h-4 w-4" />
                ) : rank <= 3 ? (
                  <Medal className="h-3.5 w-3.5" />
                ) : (
                  rank
                )}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-kid-display truncate text-sm font-bold text-[#082f49]">
                    {entry.playerName}
                  </span>
                  {isHighlighted && (
                    <span className="rounded-md bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-amber-950 shrink-0">
                      Mới!
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <span className="font-mono-num text-emerald-700">
                    Đúng {entry.correctCount}/{entry.totalQuestions}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num text-[#0369a1]">
                    {entry.score}đ
                  </span>
                  {!compact && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">
                        {formatRecordDate(entry.achievedAt)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Primary Leaderboard Metric: Average Reflex Time */}
            <div className="flex shrink-0 flex-col items-end">
              <span className="font-mono-num inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2 py-0.5 text-xs font-extrabold text-[#0369a1]">
                <Clock className="h-3 w-3 text-[#0284c7]" />
                <span>{entry.avgReflexSec.toFixed(2)}s</span>
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
};

interface LeaderboardModalProps {
  isOpen: boolean;
  entries: LeaderboardEntry[];
  highlightedId?: string | null;
  onStartChallenge: () => void;
  onClearLeaderboard: () => void;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  isOpen,
  entries,
  highlightedId = null,
  onStartChallenge,
  onClearLeaderboard,
  onClose,
}) => {
  const [confirmingClear, setConfirmingClear] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-[#082f49]/45 p-0 sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-label="Bảng thành tích Top 5 phản xạ nhanh nhất"
        className="max-h-[88dvh] w-full max-w-[460px] overflow-y-auto rounded-t-3xl border-2 border-b-0 border-amber-400 bg-[#f8fdff] px-4 pt-3.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-[#0c2d48] shadow-[0_20px_50px_rgba(8,47,73,0.35)] sm:rounded-3xl sm:border-b-2 sm:p-5"
      >
        <div className="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-amber-200 sm:hidden" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-b-[4px] border-amber-600 bg-amber-400 text-amber-950 shadow-sm">
              <Trophy className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <h2 className="font-kid-display truncate text-lg font-extrabold leading-tight text-[#082f49] sm:text-xl">
                Bảng Thành Tích Top 5
              </h2>
              <p className="mt-0.5 text-xs font-medium text-slate-600">
                Kỷ lục thời gian phản xạ sinh tồn nhanh nhất trên máy này
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setConfirmingClear(false);
              onClose();
            }}
            aria-label="Đóng bảng thành tích"
            className="btn-tactile flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-200 bg-white text-slate-600 hover:bg-sky-50 hover:text-slate-900 sm:h-8 sm:w-8"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Top 5 list */}
        <div className="mt-4 max-h-[50dvh] overflow-y-auto pr-0.5">
          <LeaderboardList entries={entries} highlightedId={highlightedId} />
        </div>

        {/* Footer actions */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-sky-200/80 pt-3.5">
          {entries.length > 0 ? (
            confirmingClear ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearLeaderboard();
                    setConfirmingClear(false);
                  }}
                  className="btn-tactile min-h-[38px] rounded-xl border border-rose-500 bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-600 sm:min-h-0 sm:px-2.5"
                >
                  Xác nhận xóa
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingClear(false)}
                  className="btn-tactile min-h-[38px] rounded-xl border border-sky-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-sky-50 sm:min-h-0 sm:px-2.5"
                >
                  Hủy
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingClear(true)}
                className="btn-tactile flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 sm:min-h-0 sm:px-2.5"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Xóa kỷ lục</span>
              </button>
            )
          ) : (
            <span className="text-[11px] font-medium text-slate-500">
              Lưu cục bộ (LocalStorage)
            </span>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setConfirmingClear(false);
                onClose();
              }}
              className="btn-tactile min-h-[40px] rounded-xl border-2 border-b-[3px] border-sky-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-sky-900 hover:bg-sky-50 sm:min-h-0"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmingClear(false);
                onStartChallenge();
              }}
              className="btn-tactile font-kid-display flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-b-[4px] border-[#c2410c] bg-[#f97316] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#ea580c] sm:min-h-0"
            >
              <Zap className="h-3.5 w-3.5 fill-amber-200" />
              <span>Thử thách ngay!</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
