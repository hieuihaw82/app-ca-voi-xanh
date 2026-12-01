import React, { useEffect, useState } from 'react';
import {
  Award,
  Check,
  Compass,
  Crown,
  Eye,
  LifeBuoy,
  Lock,
  Pencil,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import {
  ACHIEVEMENT_BADGES,
  getKidRankTitle,
  PROFILE_AVATARS,
} from '../data/badges';
import { HOTSPOTS } from '../data/education';
import { BadgeIconKey, ProfileAvatarId, UserProfileData } from '../types';
import { formatRecordDate } from '../utils/leaderboard';
import { getBadgeProgressLabel } from '../utils/profileStorage';

interface ProfileBadgesModalProps {
  isOpen: boolean;
  profile: UserProfileData;
  onUpdateName: (name: string) => void;
  onSelectAvatar: (avatarId: ProfileAvatarId) => void;
  onOpenLeaderboard: () => void;
  onStartChallenge: () => void;
  onClose: () => void;
}

const TOTAL_SAFETY_STARS = HOTSPOTS.length + 1;

export const AvatarArtwork: React.FC<{
  avatarId: ProfileAvatarId;
  className?: string;
}> = ({ avatarId, className = 'h-7 w-7' }) => {
  switch (avatarId) {
    case 'whale':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
          <path
            d="M7 22.5c0-6 5.2-10.2 12.2-10.2 4.8 0 8.8 2.6 8.8 6.8 0 3.7-3.4 6.2-8.2 6.2H12.2c-3.1 0-5.2-1.1-5.2-2.8Z"
            fill="currentColor"
          />
          <path
            d="M9.5 22c-2.6-.2-4.6-2-5.5-4.3 2 .2 3.7 1.1 4.8 2.4.8-1.6 2-2.6 3.7-3.1-.8 2.2-.8 3.8-3 5Z"
            fill="#bae6fd"
          />
          <circle cx="22.8" cy="17.8" r="1.6" fill="#082f49" />
          <circle cx="23.4" cy="17.2" r="0.5" fill="#ffffff" />
          <circle cx="20.4" cy="20.3" r="1.4" fill="#fda4af" />
          <path
            d="M17.5 11.5c0-2.5-1.5-4-3.3-4.3M17.5 11.5c0-2.5 1.5-4 3.3-4.3"
            stroke="#bae6fd"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'dolphin':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
          <path
            d="M7 24c2-8 9.2-13.5 17.8-12 2.5.4 4.7 1.8 6.2 3.6-2.8 0-4.2.9-5.1 2.2 1.2 2.4.2 5.4-3.5 6.8-4.5 1.7-9.6 1.2-15.4-.6Z"
            fill="currentColor"
          />
          <path d="M17 12.5 19.8 7l2.4 5.2" fill="#e0f2fe" />
          <circle cx="23.2" cy="16.5" r="1.5" fill="#082f49" />
          <circle cx="23.7" cy="16" r="0.5" fill="#ffffff" />
        </svg>
      );
    case 'turtle':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
          <ellipse cx="17" cy="19.5" rx="9" ry="6.8" fill="currentColor" />
          <path
            d="M11 19.5h12M17 13v13"
            stroke="#a7f3d0"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle cx="27.5" cy="17.5" r="3.4" fill="#d1fae5" />
          <circle cx="28.5" cy="16.8" r="1.1" fill="#064e3b" />
          <path
            d="M11 25.5 8.5 28M22 25.5 24.5 28"
            stroke="#d1fae5"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'starfish':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
          <path
            d="M18 6.5 21.3 13.4l7.6 1.1-5.5 5.4 1.3 7.6L18 23.9l-6.7 3.6 1.3-7.6-5.5-5.4 7.6-1.1L18 6.5Z"
            fill="currentColor"
          />
          <circle cx="15.7" cy="18.2" r="1.2" fill="#78350f" />
          <circle cx="20.3" cy="18.2" r="1.2" fill="#78350f" />
          <path
            d="M16.2 20.8c1 .9 2.6.9 3.6 0"
            stroke="#78350f"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
  }
};

function renderBadgeIcon(iconKey: BadgeIconKey, unlocked: boolean) {
  const cls = unlocked ? 'h-5 w-5 text-white' : 'h-5 w-5 text-slate-400';
  switch (iconKey) {
    case 'lifebuoy':
      return <LifeBuoy className={cls} />;
    case 'waves':
      return <Waves className={cls} />;
    case 'zap':
      return <Zap className={cls} />;
    case 'shield':
      return <ShieldCheck className={cls} />;
    case 'sparkles':
      return <Sparkles className={cls} />;
    case 'eye':
      return <Eye className={cls} />;
    case 'compass':
      return <Compass className={cls} />;
    case 'crown':
      return <Crown className={cls} />;
  }
}

export const ProfileBadgesModal: React.FC<ProfileBadgesModalProps> = ({
  isOpen,
  profile,
  onUpdateName,
  onSelectAvatar,
  onOpenLeaderboard,
  onStartChallenge,
  onClose,
}) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.playerName);

  useEffect(() => {
    setNameDraft(profile.playerName);
  }, [profile.playerName, isOpen]);

  if (!isOpen) return null;

  const unlockedCount = Object.keys(profile.unlockedBadges).length;
  const totalBadges = ACHIEVEMENT_BADGES.length;
  const progressPct = Math.round((unlockedCount / totalBadges) * 100);
  const totalStars =
    profile.discoveredHotspotIds.length + (profile.rescueCount >= 1 ? 1 : 0);
  const activeAvatarMeta =
    PROFILE_AVATARS.find((a) => a.id === profile.avatarId) ??
    PROFILE_AVATARS[0];

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameDraft.replace(/\s+/g, ' ').trim().slice(0, 24);
    if (cleaned) {
      onUpdateName(cleaned);
    }
    setIsEditingName(false);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-[#082f49]/45 p-0 sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-label="Hồ sơ học viên và Huy hiệu thành tựu"
        className="flex max-h-[90dvh] w-full max-w-[660px] flex-col overflow-hidden rounded-t-3xl border-2 border-b-0 border-sky-300 bg-[#f8fdff] text-[#0c2d48] shadow-[0_22px_54px_rgba(8,47,73,0.36)] sm:rounded-3xl sm:border-b-2"
      >
        {/* Top Profile Header */}
        <div className="border-b border-sky-200 bg-white px-4 pt-3 pb-3.5 sm:px-5 sm:py-4">
          <div className="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-sky-200 sm:hidden" />
          <div className="flex items-start justify-between gap-2.5 sm:gap-3">
            <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
              {/* Active Avatar Badge */}
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-b-[4px] text-white shadow-sm sm:h-14 sm:w-14 ${activeAvatarMeta.bg} ${activeAvatarMeta.border}`}
              >
                <AvatarArtwork
                  avatarId={profile.avatarId}
                  className="h-8 w-8 sm:h-9 sm:w-9"
                />
              </div>

              <div className="min-w-0">
                <div className="inline-flex items-center gap-1 rounded-lg bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-[#0369a1]">
                  <Award className="h-3.5 w-3.5" />
                  <span>{getKidRankTitle(unlockedCount)}</span>
                </div>

                {isEditingName ? (
                  <form
                    onSubmit={handleSaveName}
                    className="mt-1 flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      maxLength={24}
                      autoFocus
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      aria-label="Đổi tên hồ sơ học viên"
                      className="w-40 rounded-lg border-2 border-sky-300 bg-sky-50 px-2.5 py-1 text-[16px] font-bold text-[#082f49] focus:border-[#0284c7] focus:outline-none sm:w-44 sm:text-sm"
                    />
                    <button
                      type="submit"
                      className="btn-tactile flex h-9 items-center gap-1 rounded-lg bg-emerald-500 px-2.5 text-xs font-bold text-white hover:bg-emerald-600 sm:h-7"
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                      <span>Lưu</span>
                    </button>
                  </form>
                ) : (
                  <div className="mt-1 flex items-center gap-2">
                    <h2 className="font-kid-display truncate text-lg font-extrabold text-[#082f49] sm:text-xl">
                      {profile.playerName}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setIsEditingName(true)}
                      title="Đổi tên của con"
                      aria-label="Đổi tên hồ sơ"
                      className="btn-tactile flex h-8 w-8 items-center justify-center rounded-lg border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 sm:h-6 sm:w-6"
                    >
                      <Pencil className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                    </button>
                  </div>
                )}

                {/* Selectable Sea-Creature Avatar Row */}
                <div className="mt-1.5 flex items-center gap-1.5">
                  <span className="hidden text-[11px] font-medium text-slate-500 sm:inline">
                    Biểu tượng:
                  </span>
                  {PROFILE_AVATARS.map((av) => {
                    const selected = av.id === profile.avatarId;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => onSelectAvatar(av.id)}
                        title={av.label}
                        aria-label={`Chọn biểu tượng ${av.label}`}
                        className={`btn-tactile flex h-8 w-8 items-center justify-center rounded-lg border text-white sm:h-7 sm:w-7 ${av.bg} ${av.border} ${
                          selected
                            ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-white'
                            : 'opacity-70 hover:opacity-100'
                        }`}
                      >
                        <AvatarArtwork avatarId={av.id} className="h-5 w-5 sm:h-4.5 sm:w-4.5" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hồ sơ học viên"
              className="btn-tactile flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-slate-600 hover:bg-sky-100 hover:text-slate-900 sm:h-8 sm:w-8"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 4 Kid Profile Stats */}
          <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-xl border border-amber-200 bg-[#fffbeb] px-3 py-2">
              <div className="text-[11px] font-medium text-amber-800">
                Sao An Toàn
              </div>
              <div className="font-mono-num mt-0.5 flex items-center gap-1 text-base font-extrabold text-amber-600">
                <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                <span>
                  {totalStars}/{TOTAL_SAFETY_STARS}
                </span>
              </div>
            </div>
            <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-2">
              <div className="text-[11px] font-medium text-sky-800">
                Huy hiệu đạt được
              </div>
              <div className="font-mono-num mt-0.5 text-base font-extrabold text-[#0284c7]">
                {unlockedCount}/{totalBadges}
              </div>
            </div>
            <div className="rounded-xl border border-orange-200 bg-orange-50/70 px-3 py-2">
              <div className="text-[11px] font-medium text-orange-800">
                Cứu hộ thành công
              </div>
              <div className="font-mono-num mt-0.5 text-base font-extrabold text-orange-600">
                {profile.rescueCount} lần
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2">
              <div className="text-[11px] font-medium text-emerald-800">
                Phản xạ nhanh nhất
              </div>
              <div className="font-mono-num mt-0.5 text-base font-extrabold text-emerald-700">
                {profile.bestAvgReflexSec !== null
                  ? `${profile.bestAvgReflexSec.toFixed(2)}s`
                  : '—'}
              </div>
            </div>
          </div>

          {/* Overall Badge Collection Bar */}
          <div className="mt-3">
            <div className="flex items-center justify-between text-[11px] font-semibold text-sky-900">
              <span>Tiến độ sưu tập Huy hiệu thành tựu</span>
              <span className="font-mono-num text-[#0284c7]">
                {progressPct}%
              </span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-sky-100">
              <div
                className="h-full rounded-full bg-[#0284c7] transition-[width] duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Scrollable Achievement Badges Showcase */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {ACHIEVEMENT_BADGES.map((badge) => {
              const unlockedAt = profile.unlockedBadges[badge.id];
              const isUnlocked = typeof unlockedAt === 'number';
              const progressLabel = getBadgeProgressLabel(badge.id, profile);

              return (
                <div
                  key={badge.id}
                  className={`flex items-start gap-3 rounded-2xl border-2 p-3 transition-colors ${
                    isUnlocked
                      ? 'border-amber-300 bg-white shadow-sm'
                      : 'border-slate-200/90 bg-slate-50/85'
                  }`}
                >
                  {/* Medal Emblem */}
                  <div
                    className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-b-[3px] ${
                      isUnlocked
                        ? `${badge.accentBg} ${badge.accentBorder}`
                        : 'border-slate-300 bg-slate-200'
                    }`}
                  >
                    {renderBadgeIcon(badge.iconKey, isUnlocked)}
                    {!isUnlocked && (
                      <span className="absolute -right-1 -bottom-1 flex h-4.5 w-4.5 items-center justify-center rounded-full border border-white bg-slate-500 text-white">
                        <Lock className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </div>

                  {/* Badge Info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <h3
                        className={`font-kid-display truncate text-sm font-extrabold ${
                          isUnlocked ? 'text-[#082f49]' : 'text-slate-500'
                        }`}
                      >
                        {badge.title}
                      </h3>
                      <span
                        className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                          isUnlocked
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {badge.category}
                      </span>
                    </div>

                    <p
                      className={`mt-0.5 text-[11px] leading-snug ${
                        isUnlocked ? 'text-slate-600' : 'text-slate-500'
                      }`}
                    >
                      {badge.description}
                    </p>

                    <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] font-semibold">
                      <span
                        className={
                          isUnlocked ? badge.accentText : 'text-slate-500'
                        }
                      >
                        {isUnlocked ? 'Đã mở khóa' : progressLabel}
                      </span>
                      {isUnlocked && (
                        <span className="font-mono-num text-[10px] font-medium text-slate-400">
                          {formatRecordDate(unlockedAt)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sky-200 bg-white px-4 pt-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] sm:px-5 sm:py-3">
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="btn-tactile font-kid-display flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-b-[3px] border-amber-300 bg-[#fffbeb] px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0 sm:min-h-0 sm:px-3.5"
          >
            <Trophy className="h-3.5 w-3.5 text-amber-600" />
            <span>Top 5</span>
            <span className="hidden sm:inline">Bảng thành tích</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-tactile min-h-[40px] rounded-xl border-2 border-b-[3px] border-sky-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-sky-900 hover:bg-sky-50 whitespace-nowrap shrink-0 sm:min-h-0"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={onStartChallenge}
              className="btn-tactile font-kid-display flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-b-[4px] border-[#c2410c] bg-[#f97316] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#ea580c] whitespace-nowrap shrink-0 sm:min-h-0"
            >
              <Zap className="h-3.5 w-3.5 fill-amber-200" />
              <span>Săn huy hiệu!</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
