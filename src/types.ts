export type SkillMode = 'back-float' | 'tread-water' | 'indirect-rescue';

export type CameraPreset = 'overview' | 'underwater' | 'closeup';

export type RescuePhase =
  | 'idle'
  | 'throwing'
  | 'missed'
  | 'grabbing'
  | 'pulling'
  | 'rescued';

export type AnchorKey =
  | 'head'
  | 'torso'
  | 'rightHand'
  | 'leftHand'
  | 'feet'
  | 'buoy'
  | 'rescuePost';

export interface HotspotInfo {
  id: string;
  mode: SkillMode;
  anchorKey: AnchorKey;
  /** Biểu tượng hình (emoji) để trẻ chưa đọc thạo vẫn nhận ra. */
  icon: string;
  label: string;
  title: string;
  tip: string;
  keyAction: string;
}

export interface SimulationState {
  mode: SkillMode;
  speed: number; // 0.2 to 1.5
  turbulence: number; // 0 to 1
  underwaterVisibility: boolean;
  showHotspots: boolean;
  isPaused: boolean;
  rescuePhase: RescuePhase;
}

export interface ProjectedHotspot {
  id: string;
  anchorX: number;
  anchorY: number;
  labelX: number;
  labelY: number;
  visible: boolean;
}

export interface ChallengeQuestion {
  id: string;
  kind?: 'hotspot' | 'rescue-throw';
  mode: SkillMode;
  recommendedCamera: CameraPreset;
  targetHotspotId: string;
  prompt: string;
  hint: string;
  timeLimitSec?: number;
}

export type ChallengeStatus = 'idle' | 'playing' | 'summary';

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  avgReflexSec: number;
  score: number;
  correctCount: number;
  totalQuestions: number;
  achievedAt: number;
}

export type BadgeId =
  | 'junior-rescuer'
  | 'back-float-master'
  | 'lightning-reflex'
  | 'tread-water-pro'
  | 'perfect-quiz'
  | 'underwater-explorer'
  | 'guide-graduate'
  | 'safety-hero';

export type ProfileAvatarId = 'whale' | 'dolphin' | 'turtle' | 'starfish';

export type BadgeIconKey =
  | 'lifebuoy'
  | 'waves'
  | 'zap'
  | 'shield'
  | 'sparkles'
  | 'eye'
  | 'compass'
  | 'crown';

export interface AchievementBadgeDef {
  id: BadgeId;
  title: string;
  description: string;
  category: 'Kỹ năng' | 'Cứu hộ' | 'Phản xạ' | 'Khám phá';
  iconKey: BadgeIconKey;
  accentBg: string;
  accentBorder: string;
  accentText: string;
}

export interface UserProfileData {
  playerName: string;
  avatarId: ProfileAvatarId;
  unlockedBadges: Partial<Record<BadgeId, number>>;
  discoveredHotspotIds: string[];
  rescueCount: number;
  challengesCompleted: number;
  perfectChallengesCount: number;
  bestAvgReflexSec: number | null;
  bestScore: number;
  underwaterExplored: boolean;
  guideCompleted: boolean;
}



