import { HOTSPOTS } from '../data/education';
import {
  BadgeId,
  ProfileAvatarId,
  UserProfileData,
} from '../types';
import { loadLastPlayerName } from './leaderboard';
import { STORAGE_KEYS } from './storageKeys';

const PROFILE_STORAGE_KEY = STORAGE_KEYS.profile;

const BACK_FLOAT_IDS = HOTSPOTS.filter((h) => h.mode === 'back-float').map(
  (h) => h.id
);
const TREAD_WATER_IDS = HOTSPOTS.filter((h) => h.mode === 'tread-water').map(
  (h) => h.id
);
const ALL_HOTSPOT_IDS = new Set(HOTSPOTS.map((h) => h.id));
const VALID_AVATARS = new Set<ProfileAvatarId>([
  'whale',
  'dolphin',
  'turtle',
  'starfish',
]);
const VALID_BADGE_IDS = new Set<BadgeId>([
  'junior-rescuer',
  'back-float-master',
  'lightning-reflex',
  'tread-water-pro',
  'perfect-quiz',
  'underwater-explorer',
  'guide-graduate',
  'safety-hero',
]);

export function createDefaultProfile(): UserProfileData {
  return {
    playerName: loadLastPlayerName() || 'Cá Voi Nhỏ',
    avatarId: 'whale',
    unlockedBadges: {},
    discoveredHotspotIds: [],
    rescueCount: 0,
    challengesCompleted: 0,
    perfectChallengesCount: 0,
    bestAvgReflexSec: null,
    bestScore: 0,
    underwaterExplored: false,
    guideCompleted: false,
  };
}

export function loadUserProfile(): UserProfileData {
  const fallback = createDefaultProfile();
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const playerName =
      typeof parsed.playerName === 'string' && parsed.playerName.trim()
        ? parsed.playerName.replace(/\s+/g, ' ').trim().slice(0, 24)
        : fallback.playerName;

    const avatarId: ProfileAvatarId =
      typeof parsed.avatarId === 'string' &&
      VALID_AVATARS.has(parsed.avatarId as ProfileAvatarId)
        ? (parsed.avatarId as ProfileAvatarId)
        : 'whale';

    const unlockedBadges: Partial<Record<BadgeId, number>> = {};
    if (parsed.unlockedBadges && typeof parsed.unlockedBadges === 'object') {
      for (const [k, v] of Object.entries(
        parsed.unlockedBadges as Record<string, unknown>
      )) {
        if (
          VALID_BADGE_IDS.has(k as BadgeId) &&
          typeof v === 'number' &&
          Number.isFinite(v)
        ) {
          unlockedBadges[k as BadgeId] = v;
        }
      }
    }

    const discoveredHotspotIds = Array.isArray(parsed.discoveredHotspotIds)
      ? Array.from(
          new Set(
            parsed.discoveredHotspotIds.filter(
              (id): id is string =>
                typeof id === 'string' && ALL_HOTSPOT_IDS.has(id)
            )
          )
        )
      : [];

    const rescueCount =
      typeof parsed.rescueCount === 'number' &&
      Number.isFinite(parsed.rescueCount) &&
      parsed.rescueCount >= 0
        ? Math.floor(parsed.rescueCount)
        : 0;

    const challengesCompleted =
      typeof parsed.challengesCompleted === 'number' &&
      Number.isFinite(parsed.challengesCompleted) &&
      parsed.challengesCompleted >= 0
        ? Math.floor(parsed.challengesCompleted)
        : 0;

    const perfectChallengesCount =
      typeof parsed.perfectChallengesCount === 'number' &&
      Number.isFinite(parsed.perfectChallengesCount) &&
      parsed.perfectChallengesCount >= 0
        ? Math.floor(parsed.perfectChallengesCount)
        : 0;

    const bestAvgReflexSec =
      typeof parsed.bestAvgReflexSec === 'number' &&
      Number.isFinite(parsed.bestAvgReflexSec) &&
      parsed.bestAvgReflexSec > 0
        ? parsed.bestAvgReflexSec
        : null;

    const bestScore =
      typeof parsed.bestScore === 'number' &&
      Number.isFinite(parsed.bestScore) &&
      parsed.bestScore >= 0
        ? Math.floor(parsed.bestScore)
        : 0;

    return {
      playerName,
      avatarId,
      unlockedBadges,
      discoveredHotspotIds,
      rescueCount,
      challengesCompleted,
      perfectChallengesCount,
      bestAvgReflexSec,
      bestScore,
      underwaterExplored: Boolean(parsed.underwaterExplored),
      guideCompleted: Boolean(parsed.guideCompleted),
    };
  } catch {
    return fallback;
  }
}

export function saveUserProfile(profile: UserProfileData): void {
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore private mode / quota errors gracefully
  }
}

export function evaluateAndUnlockBadges(profile: UserProfileData): {
  nextProfile: UserProfileData;
  newlyUnlocked: BadgeId[];
} {
  const discoveredSet = new Set(profile.discoveredHotspotIds);
  const backFloatDone = BACK_FLOAT_IDS.every((id) => discoveredSet.has(id));
  const treadWaterDone = TREAD_WATER_IDS.every((id) => discoveredSet.has(id));
  const allSafetyStars =
    discoveredSet.size >= HOTSPOTS.length && profile.rescueCount >= 1;

  const checks: { id: BadgeId; earned: boolean }[] = [
    { id: 'junior-rescuer', earned: profile.rescueCount >= 1 },
    { id: 'back-float-master', earned: backFloatDone },
    {
      id: 'lightning-reflex',
      earned:
        profile.bestAvgReflexSec !== null && profile.bestAvgReflexSec <= 2.5,
    },
    { id: 'tread-water-pro', earned: treadWaterDone },
    { id: 'perfect-quiz', earned: profile.perfectChallengesCount >= 1 },
    { id: 'underwater-explorer', earned: profile.underwaterExplored },
    { id: 'guide-graduate', earned: profile.guideCompleted },
    { id: 'safety-hero', earned: allSafetyStars },
  ];

  const newlyUnlocked: BadgeId[] = [];
  const nextUnlocked: Partial<Record<BadgeId, number>> = {
    ...profile.unlockedBadges,
  };
  const now = Date.now();

  for (const check of checks) {
    if (check.earned && !nextUnlocked[check.id]) {
      nextUnlocked[check.id] = now;
      newlyUnlocked.push(check.id);
    }
  }

  if (newlyUnlocked.length === 0) {
    return { nextProfile: profile, newlyUnlocked: [] };
  }

  return {
    nextProfile: {
      ...profile,
      unlockedBadges: nextUnlocked,
    },
    newlyUnlocked,
  };
}

export function getBadgeProgressLabel(
  badgeId: BadgeId,
  profile: UserProfileData
): string {
  const discoveredSet = new Set(profile.discoveredHotspotIds);
  switch (badgeId) {
    case 'junior-rescuer':
      return profile.rescueCount >= 1
        ? `Đã cứu ${profile.rescueCount} lần`
        : '0/1 lần cứu hộ';
    case 'back-float-master': {
      const done = BACK_FLOAT_IDS.filter((id) => discoveredSet.has(id)).length;
      return `${done}/${BACK_FLOAT_IDS.length} điểm kỹ thuật`;
    }
    case 'tread-water-pro': {
      const done = TREAD_WATER_IDS.filter((id) => discoveredSet.has(id)).length;
      return `${done}/${TREAD_WATER_IDS.length} điểm kỹ thuật`;
    }
    case 'lightning-reflex':
      return profile.bestAvgReflexSec !== null
        ? `Tốt nhất: ${profile.bestAvgReflexSec.toFixed(2)}s (mục tiêu ≤ 2.5s)`
        : 'Mục tiêu: ≤ 2.50s';
    case 'perfect-quiz':
      return profile.perfectChallengesCount >= 1
        ? `Đạt 100% (${profile.perfectChallengesCount} lần)`
        : 'Cần đúng 6/6 câu';
    case 'underwater-explorer':
      return profile.underwaterExplored ? 'Đã khám phá' : 'Chưa mở góc dưới nước';
    case 'guide-graduate':
      return profile.guideCompleted
        ? 'Đã hoàn thành hướng dẫn'
        : 'Cần hoàn thành Hướng dẫn';
    case 'safety-hero': {
      const stars = discoveredSet.size + (profile.rescueCount >= 1 ? 1 : 0);
      return `${stars}/${HOTSPOTS.length + 1} Sao An Toàn`;
    }
  }
}
