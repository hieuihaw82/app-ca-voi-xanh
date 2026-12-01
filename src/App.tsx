import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Award, BookOpen, Star, Trophy } from 'lucide-react';
import { ControlDock } from './components/ControlDock';
import {
  HotspotDomHandle,
  HotspotOverlay,
} from './components/HotspotOverlay';
import { InteractiveGuideOverlay } from './components/InteractiveGuideOverlay';
import { LeaderboardModal } from './components/LeaderboardModal';
import {
  AvatarArtwork,
  ProfileBadgesModal,
} from './components/ProfileBadgesModal';
import {
  ChallengeFeedback,
  QuickChallengeOverlay,
} from './components/QuickChallengeOverlay';
import { HoldButton } from './components/HoldButton';
import { ACHIEVEMENT_BADGES, PROFILE_AVATARS } from './data/badges';
import { HOTSPOTS, SKILL_MODES } from './data/education';
import { TUTORIAL_STEPS } from './data/tutorialSteps';
import {
  levelIntroVoiceId,
  tipVoiceId,
  tipVoiceScript,
} from './data/voiceLines';
import {
  buildChallengeDeck,
  CHALLENGE_ROUND_COUNT,
  MAX_CHALLENGE_LIVES,
  roundTurbulence,
  scoreHotspotAnswer,
  scoreRescueHit,
} from './game/challenge';
import { useTeacherMode } from './hooks/useTeacherMode';
import { getLevelForSkill } from './levels/levels';
import type { PoolSceneManager } from './scene/PoolSceneManager';
import {
  BadgeId,
  CameraPreset,
  ChallengeQuestion,
  ChallengeStatus,
  LeaderboardEntry,
  ProfileAvatarId,
  ProjectedHotspot,
  RescuePhase,
  SkillMode,
  UserProfileData,
} from './types';
import { haptics } from './utils/haptics';
import {
  clearLeaderboard,
  loadLeaderboard,
  saveLeaderboardEntry,
} from './utils/leaderboard';
import {
  evaluateAndUnlockBadges,
  loadUserProfile,
  saveUserProfile,
} from './utils/profileStorage';
import {
  voiceoverPlayer,
  VoiceoverState,
} from './utils/voiceoverPlayer';

const TOTAL_SAFETY_STARS = HOTSPOTS.length + 1;
const DEFAULT_QUESTION_DURATION_SEC = 12;
/** Đồng hồ câu hỏi dừng tối đa chừng này giây khi Cá Voi Xanh đang đọc câu hỏi. */
const MAX_PROMPT_PAUSE_MS = 9000;
const SLOW_SPEED = 0.45;
const NORMAL_SPEED = 1.0;
const CALM_TURBULENCE = 0.25;
const WAVY_TURBULENCE = 0.7;

export default function App() {
  const [teacherMode, toggleTeacherMode] = useTeacherMode();
  const [sceneReady, setSceneReady] = useState<boolean>(false);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneManagerRef = useRef<PoolSceneManager | null>(null);
  const hotspotHandlesRef = useRef<Map<string, HotspotDomHandle>>(new Map());
  const toastTimerRef = useRef<number | null>(null);
  const challengeAdvanceTimerRef = useRef<number | null>(null);
  const guideAutoAdvanceTimerRef = useRef<number | null>(null);
  const lastTickSecondRef = useRef<number>(99);
  const questionStartedAtRef = useRef<number>(0);
  const soundEnabledRef = useRef<boolean>(true);
  const promptSpeakingRef = useRef<boolean>(false);

  const [mode, setMode] = useState<SkillMode>('back-float');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [speed, setSpeed] = useState<number>(1.0);
  const [turbulence, setTurbulence] = useState<number>(0.25);
  const [underwaterVisibility, setUnderwaterVisibility] =
    useState<boolean>(false);
  const [showHotspots, setShowHotspots] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(true);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [rescuePhase, setRescuePhase] = useState<RescuePhase>('idle');
  const [selectedHotspotId, setSelectedHotspotId] = useState<string | null>(
    null
  );
  const [userProfile, setUserProfile] = useState<UserProfileData>(() =>
    loadUserProfile()
  );
  const [leaderboardEntries, setLeaderboardEntries] = useState<
    LeaderboardEntry[]
  >(() => loadLeaderboard());
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState<boolean>(false);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);
  const [savedRecordId, setSavedRecordId] = useState<string | null>(null);
  const [savedRank, setSavedRank] = useState<number | null>(null);
  const [challengeUnlockedBadges, setChallengeUnlockedBadges] = useState<
    BadgeId[]
  >([]);

  const [rewardBanner, setRewardBanner] = useState<string | null>(null);
  const [isDockCollapsed, setIsDockCollapsed] = useState<boolean>(false);
  const [webglError, setWebglError] = useState<string>('');

  // Quick Challenge (Thử thách nhanh) state
  const [challengeStatus, setChallengeStatus] =
    useState<ChallengeStatus>('idle');
  const [challengeQuestions, setChallengeQuestions] = useState<
    ChallengeQuestion[]
  >([]);
  const [questionIndex, setQuestionIndex] = useState<number>(0);
  const [questionDuration, setQuestionDuration] = useState<number>(
    DEFAULT_QUESTION_DURATION_SEC
  );
  const [timeLeft, setTimeLeft] = useState<number>(
    DEFAULT_QUESTION_DURATION_SEC
  );
  const [isQuestionLocked, setIsQuestionLocked] = useState<boolean>(false);
  const [challengeScore, setChallengeScore] = useState<number>(0);
  const [challengeStreak, setChallengeStreak] = useState<number>(0);
  const [challengeLives, setChallengeLives] =
    useState<number>(MAX_CHALLENGE_LIVES);
  const [challengeCorrectCount, setChallengeCorrectCount] = useState<number>(0);
  const [reflexTimes, setReflexTimes] = useState<number[]>([]);
  const [challengeFeedback, setChallengeFeedback] =
    useState<ChallengeFeedback | null>(null);
  const [challengeRevealedId, setChallengeRevealedId] = useState<string | null>(
    null
  );
  const [challengeWrongIds, setChallengeWrongIds] = useState<Set<string>>(
    () => new Set()
  );
  const [lastRescueMissDirection, setLastRescueMissDirection] = useState<
    'short' | 'far' | null
  >(null);
  const [challengeRescueAttempts, setChallengeRescueAttempts] =
    useState<number>(0);

  // Interactive Guided Tutorial (Hướng dẫn tương tác) + Vietnamese Voiceover state
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(false);
  const [guideStepIndex, setGuideStepIndex] = useState<number>(0);
  const [completedGuideStepIds, setCompletedGuideStepIds] = useState<
    Set<string>
  >(() => new Set());
  const [justCompletedGuideStep, setJustCompletedGuideStep] =
    useState<boolean>(false);
  const [autoVoiceEnabled, setAutoVoiceEnabled] = useState<boolean>(true);
  const [voiceoverState, setVoiceoverState] = useState<VoiceoverState>({
    status: 'idle',
    stepId: null,
    errorMessage: null,
    source: null,
  });

  // Refs to read fresh challenge metrics & user profile without stale closures
  const userProfileRef = useRef<UserProfileData>(userProfile);
  userProfileRef.current = userProfile;

  const challengeMetricsRef = useRef({
    score: 0,
    correctCount: 0,
    reflexTimes: [] as number[],
    totalQuestions: CHALLENGE_ROUND_COUNT,
  });
  challengeMetricsRef.current = {
    score: challengeScore,
    correctCount: challengeCorrectCount,
    reflexTimes,
    totalQuestions: challengeQuestions.length || CHALLENGE_ROUND_COUNT,
  };

  const discoveredIds = useMemo(
    () => new Set(userProfile.discoveredHotspotIds),
    [userProfile.discoveredHotspotIds]
  );
  const rescueStarEarned = userProfile.rescueCount >= 1;
  const unlockedBadgeCount = Object.keys(userProfile.unlockedBadges).length;
  const activeAvatarMeta =
    PROFILE_AVATARS.find((a) => a.id === userProfile.avatarId) ??
    PROFILE_AVATARS[0];

  const isChallengePlaying = challengeStatus === 'playing';
  const currentQuestion: ChallengeQuestion | null =
    isChallengePlaying && challengeQuestions[questionIndex]
      ? challengeQuestions[questionIndex]
      : null;
  const currentGuideStep = isGuideOpen
    ? TUTORIAL_STEPS[guideStepIndex] ?? null
    : null;

  soundEnabledRef.current = soundEnabled;
  const isPromptSpeaking =
    currentQuestion !== null &&
    voiceoverState.stepId === currentQuestion.id &&
    (voiceoverState.status === 'loading' || voiceoverState.status === 'playing');
  promptSpeakingRef.current = isPromptSpeaking;

  const avgReflexSec = useMemo(() => {
    if (reflexTimes.length === 0) return 0;
    const sum = reflexTimes.reduce((acc, v) => acc + v, 0);
    return sum / reflexTimes.length;
  }, [reflexTimes]);

  const activeSkillMeta = useMemo(
    () => SKILL_MODES.find((m) => m.id === mode) ?? SKILL_MODES[0],
    [mode]
  );

  const totalStarsEarned = discoveredIds.size + (rescueStarEarned ? 1 : 0);

  const showRewardToast = useCallback((message: string) => {
    setRewardBanner(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setRewardBanner(null);
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  const updateProfileAndCheckBadges = useCallback(
    (
      mutator: (prev: UserProfileData) => UserProfileData,
      options?: { suppressToast?: boolean }
    ): BadgeId[] => {
      const mutated = mutator(userProfileRef.current);
      const { nextProfile, newlyUnlocked } = evaluateAndUnlockBadges(mutated);
      userProfileRef.current = nextProfile;
      saveUserProfile(nextProfile);
      setUserProfile(nextProfile);

      if (newlyUnlocked.length > 0 && !options?.suppressToast) {
        const firstDef = ACHIEVEMENT_BADGES.find(
          (b) => b.id === newlyUnlocked[0]
        );
        if (firstDef) {
          const extra =
            newlyUnlocked.length > 1
              ? ` (+${newlyUnlocked.length - 1} huy hiệu khác)`
              : '';
          showRewardToast(
            `Mở khóa Huy hiệu mới: "${firstDef.title}"${extra}!`
          );
          haptics.celebrate();
          sceneManagerRef.current?.playVictoryChime();
        }
      }

      return newlyUnlocked;
    },
    [showRewardToast]
  );

  // Subscribe to Vietnamese tutorial voiceover playback state
  useEffect(() => {
    return voiceoverPlayer.subscribe(setVoiceoverState);
  }, []);

  const clearChallengeAdvanceTimer = useCallback(() => {
    if (challengeAdvanceTimerRef.current) {
      window.clearTimeout(challengeAdvanceTimerRef.current);
      challengeAdvanceTimerRef.current = null;
    }
  }, []);

  const applyQuestionToScene = useCallback(
    (q: ChallengeQuestion, roundIndex: number) => {
      const duration = q.timeLimitSec ?? DEFAULT_QUESTION_DURATION_SEC;
      const isRescueRound = q.kind === 'rescue-throw';

      setMode(q.mode);
      setCameraPreset(q.recommendedCamera);
      setTurbulence(roundTurbulence(q, roundIndex));
      setUnderwaterVisibility(q.recommendedCamera === 'underwater');
      setShowHotspots(!isRescueRound);
      setIsPaused(false);
      setSelectedHotspotId(null);
      setQuestionDuration(duration);
      setTimeLeft(duration);
      setIsQuestionLocked(false);
      setChallengeFeedback(null);
      setChallengeRevealedId(null);
      setChallengeWrongIds(new Set());
      setLastRescueMissDirection(null);
      setChallengeRescueAttempts(0);
      lastTickSecondRef.current = 99;
      questionStartedAtRef.current = performance.now();

      // Cá Voi Xanh đọc câu hỏi; đồng hồ chỉ chạy khi đọc xong
      if (soundEnabledRef.current) {
        void voiceoverPlayer.play(q.id, q.prompt);
      } else {
        voiceoverPlayer.stop();
      }

      // Schedule camera preset slightly after mode sync so Three.js frames the exact zone cleanly
      window.setTimeout(() => {
        if (isRescueRound) {
          sceneManagerRef.current?.resetRescue();
        }
        sceneManagerRef.current?.setCameraPreset(q.recommendedCamera);
      }, 30);
    },
    []
  );

  const clearGuideAutoAdvanceTimer = useCallback(() => {
    if (guideAutoAdvanceTimerRef.current) {
      window.clearTimeout(guideAutoAdvanceTimerRef.current);
      guideAutoAdvanceTimerRef.current = null;
    }
  }, []);

  const applyGuideStep = useCallback(
    (idx: number) => {
      clearGuideAutoAdvanceTimer();
      const clampedIdx = Math.max(
        0,
        Math.min(TUTORIAL_STEPS.length - 1, idx)
      );
      const step = TUTORIAL_STEPS[clampedIdx];
      if (!step) return;

      setGuideStepIndex(clampedIdx);
      setJustCompletedGuideStep(false);
      setIsDockCollapsed(false);
      setIsPaused(false);

      if (step.setupMode) {
        setMode(step.setupMode);
      }
      if (step.ensureHotspots) {
        setShowHotspots(true);
      }
      if (step.id !== 'step-hotspot') {
        setSelectedHotspotId(null);
      }
      if (step.id === 'step-rescue') {
        window.setTimeout(() => {
          sceneManagerRef.current?.resetRescue();
        }, 40);
      }
      if (step.setupCamera) {
        setCameraPreset(step.setupCamera);
        const cam = step.setupCamera;
        window.setTimeout(() => {
          sceneManagerRef.current?.setCameraPreset(cam);
        }, 35);
      }
    },
    [clearGuideAutoAdvanceTimer]
  );

  const openInteractiveGuide = useCallback(() => {
    clearChallengeAdvanceTimer();
    setChallengeStatus('idle');
    setChallengeFeedback(null);
    setChallengeRevealedId(null);
    setChallengeWrongIds(new Set());
    setIsQuestionLocked(false);
    setLastRescueMissDirection(null);
    setIsLeaderboardOpen(false);
    setIsProfileOpen(false);

    setIsGuideOpen(true);
    applyGuideStep(0);
    haptics.modeSwitch();
    sceneManagerRef.current?.playUiClick(1.12);
  }, [applyGuideStep, clearChallengeAdvanceTimer]);

  const closeInteractiveGuide = useCallback(() => {
    clearGuideAutoAdvanceTimer();
    voiceoverPlayer.stop();
    setIsGuideOpen(false);
    setJustCompletedGuideStep(false);
    haptics.tap();
    sceneManagerRef.current?.playUiClick(0.92);
  }, [clearGuideAutoAdvanceTimer]);

  const completeCurrentGuideStep = useCallback(
    (expectedStepId: string, advanceDelayMs = 1350) => {
      if (!isGuideOpen || justCompletedGuideStep) return;
      const step = TUTORIAL_STEPS[guideStepIndex];
      if (!step || step.id !== expectedStepId) return;

      const updatedCompleted = new Set(completedGuideStepIds);
      updatedCompleted.add(expectedStepId);
      setCompletedGuideStepIds(updatedCompleted);
      setJustCompletedGuideStep(true);
      haptics.starEarned();
      sceneManagerRef.current?.playStarChime();

      // Check if all 5 interactive action steps have been completed -> unlock "Học viên gương mẫu"
      const requiredActionSteps = TUTORIAL_STEPS.slice(0, -1);
      if (requiredActionSteps.every((s) => updatedCompleted.has(s.id))) {
        updateProfileAndCheckBadges((prev) =>
          prev.guideCompleted ? prev : { ...prev, guideCompleted: true }
        );
      }

      if (guideStepIndex < TUTORIAL_STEPS.length - 1) {
        clearGuideAutoAdvanceTimer();
        const nextIndex = guideStepIndex + 1;
        guideAutoAdvanceTimerRef.current = window.setTimeout(() => {
          applyGuideStep(nextIndex);
        }, advanceDelayMs);
      }
    },
    [
      applyGuideStep,
      clearGuideAutoAdvanceTimer,
      completedGuideStepIds,
      guideStepIndex,
      isGuideOpen,
      justCompletedGuideStep,
      updateProfileAndCheckBadges,
    ]
  );

  // Auto-play Vietnamese voiceover + prefetch next step whenever active guide step changes
  useEffect(() => {
    if (!isGuideOpen || !currentGuideStep) {
      voiceoverPlayer.stop();
      return;
    }

    const nextStep = TUTORIAL_STEPS[guideStepIndex + 1];
    if (nextStep) {
      voiceoverPlayer.prefetch(nextStep.id, nextStep.voiceScript);
    }

    if (autoVoiceEnabled && soundEnabled) {
      void voiceoverPlayer.play(currentGuideStep.id, currentGuideStep.voiceScript);
    } else {
      voiceoverPlayer.stop();
    }
  }, [
    autoVoiceEnabled,
    currentGuideStep,
    guideStepIndex,
    isGuideOpen,
    soundEnabled,
  ]);

  const startQuickChallenge = useCallback(() => {
    clearChallengeAdvanceTimer();
    clearGuideAutoAdvanceTimer();
    voiceoverPlayer.stop();
    setIsGuideOpen(false);
    setIsLeaderboardOpen(false);
    setIsProfileOpen(false);
    setJustCompletedGuideStep(false);
    setSavedRecordId(null);
    setSavedRank(null);
    setChallengeUnlockedBadges([]);
    setLastRescueMissDirection(null);

    const qs = buildChallengeDeck();
    if (qs.length === 0) return;

    setChallengeQuestions(qs);
    setQuestionIndex(0);
    setChallengeScore(0);
    setChallengeStreak(0);
    setChallengeLives(MAX_CHALLENGE_LIVES);
    setChallengeCorrectCount(0);
    setReflexTimes([]);
    setChallengeRescueAttempts(0);
    setChallengeStatus('playing');
    applyQuestionToScene(qs[0], 0);

    haptics.modeSwitch();
    sceneManagerRef.current?.playChallengeStart();
  }, [
    applyQuestionToScene,
    clearChallengeAdvanceTimer,
    clearGuideAutoAdvanceTimer,
  ]);

  const exitQuickChallenge = useCallback(() => {
    clearChallengeAdvanceTimer();
    voiceoverPlayer.stop();
    setChallengeStatus('idle');
    setChallengeFeedback(null);
    setChallengeRevealedId(null);
    setChallengeWrongIds(new Set());
    setIsQuestionLocked(false);
    setLastRescueMissDirection(null);
    setShowHotspots(true);
    setTurbulence(0.25);
    setSavedRecordId(null);
    setSavedRank(null);
    setChallengeUnlockedBadges([]);
    haptics.tap();
    sceneManagerRef.current?.playUiClick(0.92);
  }, [clearChallengeAdvanceTimer]);

  const finishChallenge = useCallback(() => {
    voiceoverPlayer.stop();
    setChallengeStatus('summary');
    setIsQuestionLocked(false);
    setChallengeFeedback(null);
    setChallengeRevealedId(null);
    setLastRescueMissDirection(null);
    setShowHotspots(true);
    haptics.celebrate();
    sceneManagerRef.current?.playVictoryChime();

    // Update student profile stats & unlock reflex / perfect-quiz badges
    const metrics = challengeMetricsRef.current;
    const avgSec =
      metrics.reflexTimes.length > 0
        ? metrics.reflexTimes.reduce((acc, v) => acc + v, 0) /
          metrics.reflexTimes.length
        : null;
    const isPerfect =
      metrics.totalQuestions > 0 &&
      metrics.correctCount >= metrics.totalQuestions;

    const unlockedNow = updateProfileAndCheckBadges(
      (prev) => ({
        ...prev,
        challengesCompleted: prev.challengesCompleted + 1,
        perfectChallengesCount:
          prev.perfectChallengesCount + (isPerfect ? 1 : 0),
        bestScore: Math.max(prev.bestScore, metrics.score),
        bestAvgReflexSec:
          avgSec !== null
            ? prev.bestAvgReflexSec === null
              ? Number(avgSec.toFixed(2))
              : Number(Math.min(prev.bestAvgReflexSec, avgSec).toFixed(2))
            : prev.bestAvgReflexSec,
      }),
      { suppressToast: true }
    );
    if (unlockedNow.length > 0) {
      setChallengeUnlockedBadges(unlockedNow);
    }
  }, [updateProfileAndCheckBadges]);

  const advanceOrFinishChallenge = useCallback(
    (nextIndex: number) => {
      if (nextIndex >= challengeQuestions.length) {
        finishChallenge();
      } else {
        setQuestionIndex(nextIndex);
        applyQuestionToScene(challengeQuestions[nextIndex], nextIndex);
      }
    },
    [applyQuestionToScene, challengeQuestions, finishChallenge]
  );

  // Per-question countdown timer for Quick Challenge
  useEffect(() => {
    if (challengeStatus !== 'playing' || isQuestionLocked || !currentQuestion) {
      return;
    }

    const interval = window.setInterval(() => {
      if (
        promptSpeakingRef.current &&
        performance.now() - questionStartedAtRef.current < MAX_PROMPT_PAUSE_MS
      ) {
        return;
      }
      setTimeLeft((prev) => {
        const next = Math.max(0, Number((prev - 0.1).toFixed(1)));
        const secCeil = Math.ceil(next);
        if (
          secCeil <= 3 &&
          secCeil >= 1 &&
          secCeil !== lastTickSecondRef.current
        ) {
          lastTickSecondRef.current = secCeil;
          sceneManagerRef.current?.playCountdownTick();
          haptics.countdownTick();
        }
        return next;
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, [challengeStatus, isQuestionLocked, currentQuestion]);

  // Handle time expiration cleanly (costs 1 survival heart; ends early if 0 hearts left)
  useEffect(() => {
    if (
      challengeStatus !== 'playing' ||
      isQuestionLocked ||
      !currentQuestion ||
      timeLeft > 0
    ) {
      return;
    }

    const nextLives = Math.max(0, challengeLives - 1);
    setIsQuestionLocked(true);
    setChallengeStreak(0);
    setChallengeLives(nextLives);

    if (currentQuestion.kind === 'rescue-throw') {
      setChallengeFeedback({
        type: 'timeout',
        message:
          'Hết giờ ném phao rồi! Lần tới hãy canh kim đúng vùng xanh lá nhanh hơn nhé!',
      });
    } else {
      setChallengeRevealedId(currentQuestion.targetHotspotId);
      const targetInfo = HOTSPOTS.find(
        (h) => h.id === currentQuestion.targetHotspotId
      );
      setChallengeFeedback({
        type: 'timeout',
        message:
          nextLives <= 0
            ? `Hết giờ và hết tim rồi! Đáp án đúng là: "${targetInfo?.label ?? ''}"`
            : `Hết giờ rồi (-1 tim)! Đáp án đúng là: "${targetInfo?.label ?? ''}"`,
      });
    }

    sceneManagerRef.current?.playWrongTone();
    haptics.wrongTap();

    const nextIdx = questionIndex + 1;
    clearChallengeAdvanceTimer();
    challengeAdvanceTimerRef.current = window.setTimeout(() => {
      if (nextLives <= 0) {
        finishChallenge();
      } else {
        advanceOrFinishChallenge(nextIdx);
      }
    }, 1550);
  }, [
    advanceOrFinishChallenge,
    challengeLives,
    challengeStatus,
    clearChallengeAdvanceTimer,
    currentQuestion,
    finishChallenge,
    isQuestionLocked,
    questionIndex,
    timeLeft,
  ]);

  // Direct DOM positioning callback for 3D-tracked hotspots + SVG leader lines (zero React re-renders per frame)
  const handleHotspotsProjected = useCallback(
    (projected: ProjectedHotspot[]) => {
      const map = hotspotHandlesRef.current;
      for (let i = 0; i < projected.length; i++) {
        const item = projected[i];
        const handle = map.get(item.id);
        if (!handle) continue;

        const { labelEl, lineEl, dotEl } = handle;
        if (item.visible) {
          const ax = Math.round(item.anchorX);
          const ay = Math.round(item.anchorY);
          const lx = Math.round(item.labelX);
          const ly = Math.round(item.labelY);

          if (labelEl) {
            labelEl.style.opacity = '1';
            labelEl.style.pointerEvents = 'auto';
            labelEl.style.transform = `translate3d(${lx}px, ${ly}px, 0) translate(-50%, -50%)`;
          }
          if (lineEl) {
            lineEl.style.opacity = '1';
            lineEl.setAttribute('x1', String(ax));
            lineEl.setAttribute('y1', String(ay));
            lineEl.setAttribute('x2', String(lx));
            lineEl.setAttribute('y2', String(ly));
          }
          if (dotEl) {
            dotEl.style.opacity = '1';
            dotEl.setAttribute('cx', String(ax));
            dotEl.setAttribute('cy', String(ay));
          }
        } else {
          if (labelEl) {
            labelEl.style.opacity = '0';
            labelEl.style.pointerEvents = 'none';
          }
          if (lineEl) lineEl.style.opacity = '0';
          if (dotEl) dotEl.style.opacity = '0';
        }
      }
    },
    []
  );

  const registerHotspotHandle = useCallback(
    (
      id: string,
      part: keyof HotspotDomHandle,
      el: HTMLDivElement | SVGLineElement | SVGCircleElement | null
    ) => {
      const map = hotspotHandlesRef.current;
      let existing = map.get(id);
      if (!existing) {
        existing = { labelEl: null, lineEl: null, dotEl: null };
        map.set(id, existing);
      }
      if (part === 'labelEl') existing.labelEl = el as HTMLDivElement | null;
      else if (part === 'lineEl') existing.lineEl = el as SVGLineElement | null;
      else existing.dotEl = el as SVGCircleElement | null;

      if (!existing.labelEl && !existing.lineEl && !existing.dotEl) {
        map.delete(id);
      }
    },
    []
  );

  const handleRescuePhaseChange = useCallback(
    (phase: RescuePhase) => {
      setRescuePhase(phase);
      if (phase === 'grabbing' || phase === 'rescued') {
        setLastRescueMissDirection(null);
      }
      if (phase === 'rescued') {
        const unlocked = updateProfileAndCheckBadges((prev) => ({
          ...prev,
          rescueCount: prev.rescueCount + 1,
        }));
        if (unlocked.length === 0) {
          showRewardToast('Tuyệt vời! Con đã cứu bạn vào bờ an toàn!');
        }
      }
    },
    [showRewardToast, updateProfileAndCheckBadges]
  );

  // Mount Three.js scene once in isolated canvas container
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    // three.js (~700 kB) được tải sau khi giao diện đã hiện, để máy yếu
    // không phải chờ màn hình trắng.
    let manager: PoolSceneManager | null = null;
    let cancelled = false;

    const unlockOnce = () => {
      manager?.unlockAudio();
      if (!manager) return;
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });

    import('./scene/PoolSceneManager')
      .then(({ PoolSceneManager: SceneManager }) => {
        if (cancelled) return;
        manager = new SceneManager(container, {
          onRescuePhaseChange: handleRescuePhaseChange,
          onHotspotsProjected: handleHotspotsProjected,
          onWebglError: (msg) => setWebglError(msg),
        });
        sceneManagerRef.current = manager;
        setSceneReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          setWebglError(
            'Không tải được bể bơi 3D. Con kiểm tra mạng rồi tải lại trang nhé!'
          );
        }
      });

    return () => {
      cancelled = true;
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (challengeAdvanceTimerRef.current) {
        window.clearTimeout(challengeAdvanceTimerRef.current);
      }
      if (guideAutoAdvanceTimerRef.current) {
        window.clearTimeout(guideAutoAdvanceTimerRef.current);
      }
      voiceoverPlayer.dispose();
      manager?.dispose();
      sceneManagerRef.current = null;
      setSceneReady(false);
    };
  }, [handleHotspotsProjected, handleRescuePhaseChange]);

  // Detect real 3D camera drag / zoom interaction for Interactive Guide Step 1
  useEffect(() => {
    if (
      !isGuideOpen ||
      currentGuideStep?.id !== 'step-orbit' ||
      justCompletedGuideStep
    ) {
      return;
    }
    const container = canvasMountRef.current;
    if (!container) return;

    let startX: number | null = null;
    let startY: number | null = null;

    const onPointerDown = (e: PointerEvent) => {
      startX = e.clientX;
      startY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (startX === null || startY === null) return;
      const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
      if (dist > 28) {
        startX = null;
        startY = null;
        completeCurrentGuideStep('step-orbit');
      }
    };
    const onPointerUp = () => {
      startX = null;
      startY = null;
    };
    const onWheel = () => {
      completeCurrentGuideStep('step-orbit');
    };

    container.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    container.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('wheel', onWheel);
    };
  }, [
    completeCurrentGuideStep,
    currentGuideStep?.id,
    isGuideOpen,
    justCompletedGuideStep,
  ]);

  // Sync React UI controls to Three.js engine without tearing down canvas
  useEffect(() => {
    sceneManagerRef.current?.updateSettings({
      mode,
      speed,
      turbulence,
      underwaterVisibility,
      showHotspots,
      isPaused,
    });
  }, [
    mode,
    speed,
    turbulence,
    underwaterVisibility,
    showHotspots,
    isPaused,
    sceneReady,
  ]);

  useEffect(() => {
    sceneManagerRef.current?.setSoundEnabled(soundEnabled);
    if (!soundEnabled) voiceoverPlayer.stop();
  }, [soundEnabled, sceneReady]);

  useEffect(() => {
    haptics.setEnabled(hapticsEnabled);
  }, [hapticsEnabled]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'Escape') {
        if (isProfileOpen) {
          setIsProfileOpen(false);
          haptics.tap();
        } else if (isLeaderboardOpen) {
          setIsLeaderboardOpen(false);
          haptics.tap();
        } else if (challengeStatus !== 'idle') {
          exitQuickChallenge();
        } else if (isGuideOpen) {
          closeInteractiveGuide();
        }
      } else if (e.key === 'g' || e.key === 'G') {
        if (isGuideOpen) {
          closeInteractiveGuide();
        } else {
          openInteractiveGuide();
        }
      } else if (e.key === 'h' || e.key === 'H') {
        setIsDockCollapsed((prev) => !prev);
        haptics.tap();
      } else if (e.key === 'm' || e.key === 'M') {
        setSoundEnabled((prev) => !prev);
        haptics.tap();
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPaused((prev) => !prev);
        haptics.tap();
        sceneManagerRef.current?.playUiClick(0.95);
      } else if (challengeStatus === 'idle' && e.key === '1') {
        setMode('back-float');
        setSelectedHotspotId(null);
        haptics.modeSwitch();
        sceneManagerRef.current?.playUiClick(1.0);
      } else if (challengeStatus === 'idle' && e.key === '2') {
        setMode('tread-water');
        setSelectedHotspotId(null);
        haptics.modeSwitch();
        sceneManagerRef.current?.playUiClick(1.08);
      } else if (challengeStatus === 'idle' && e.key === '3') {
        setMode('indirect-rescue');
        setSelectedHotspotId(null);
        haptics.modeSwitch();
        sceneManagerRef.current?.playUiClick(1.16);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    challengeStatus,
    closeInteractiveGuide,
    exitQuickChallenge,
    isGuideOpen,
    isLeaderboardOpen,
    isProfileOpen,
    openInteractiveGuide,
  ]);

  const handleModeChange = (nextMode: SkillMode) => {
    if (challengeStatus !== 'idle') {
      clearChallengeAdvanceTimer();
      setChallengeStatus('idle');
      setChallengeFeedback(null);
      setChallengeRevealedId(null);
      setChallengeWrongIds(new Set());
      setIsQuestionLocked(false);
      setShowHotspots(true);
    }
    setLastRescueMissDirection(null);
    setMode(nextMode);
    setSelectedHotspotId(null);
    haptics.modeSwitch();
    sceneManagerRef.current?.playUiClick(1.05);

    // Cá Voi Xanh giới thiệu màn chơi bằng giọng nói (trừ khi đang hướng dẫn)
    if (!isGuideOpen && soundEnabled) {
      const level = getLevelForSkill(nextMode);
      void voiceoverPlayer.play(levelIntroVoiceId(level.id), level.intro);
    } else if (!isGuideOpen) {
      voiceoverPlayer.stop();
    }
  };

  const handleCameraPresetChange = (preset: CameraPreset) => {
    setCameraPreset(preset);
    sceneManagerRef.current?.setCameraPreset(preset);
    if (preset === 'underwater') {
      completeCurrentGuideStep('step-underwater');
      updateProfileAndCheckBadges((prev) =>
        prev.underwaterExplored ? prev : { ...prev, underwaterExplored: true }
      );
    }
  };

  // Các nút to của giao diện trẻ em
  const handleToggleUnderwaterView = () => {
    const isOn = cameraPreset === 'underwater' || underwaterVisibility;
    haptics.tap();
    sceneManagerRef.current?.playUiClick(isOn ? 0.92 : 1.1);
    if (isOn) {
      setUnderwaterVisibility(false);
      handleCameraPresetChange('overview');
    } else {
      setUnderwaterVisibility(true);
      handleCameraPresetChange('underwater');
    }
  };

  const handleToggleSlowMotion = () => {
    setSpeed((prev) => (prev < 0.75 ? NORMAL_SPEED : SLOW_SPEED));
    haptics.tap();
    sceneManagerRef.current?.playUiClick(1.0);
    completeCurrentGuideStep('step-sliders');
  };

  const handleToggleWaves = () => {
    setTurbulence((prev) => (prev >= 0.5 ? CALM_TURBULENCE : WAVY_TURBULENCE));
    haptics.tap();
    sceneManagerRef.current?.playUiClick(1.04);
    completeCurrentGuideStep('step-sliders');
  };

  const handleSpeakTip = (hotspotId: string) => {
    const hotspot = HOTSPOTS.find((h) => h.id === hotspotId);
    if (!hotspot) return;
    haptics.tap();
    void voiceoverPlayer.play(tipVoiceId(hotspot.id), tipVoiceScript(hotspot));
  };

  const handleSelectHotspot = (id: string | null) => {
    // Handle Quick Challenge answer click!
    if (challengeStatus === 'playing') {
      if (
        !id ||
        !currentQuestion ||
        currentQuestion.kind === 'rescue-throw' ||
        isQuestionLocked
      ) {
        return;
      }

      if (id === currentQuestion.targetHotspotId) {
        const elapsed = Math.max(0.2, questionDuration - timeLeft);
        const nextStreak = challengeStreak + 1;
        const earned = scoreHotspotAnswer(timeLeft, nextStreak);
        voiceoverPlayer.stop();

        setIsQuestionLocked(true);
        setChallengeRevealedId(id);
        setChallengeScore((prev) => prev + earned);
        setChallengeStreak(nextStreak);
        setChallengeCorrectCount((prev) => prev + 1);
        setReflexTimes((prev) => [...prev, elapsed]);
        updateProfileAndCheckBadges(
          (prev) =>
            prev.discoveredHotspotIds.includes(id)
              ? prev
              : {
                  ...prev,
                  discoveredHotspotIds: [...prev.discoveredHotspotIds, id],
                },
          { suppressToast: true }
        );

        setChallengeFeedback({
          type: 'correct',
          message: `Chính xác! +${earned} điểm · Phản xạ ${elapsed.toFixed(1)}s`,
        });

        haptics.starEarned();
        sceneManagerRef.current?.playStarChime();

        const nextIdx = questionIndex + 1;
        clearChallengeAdvanceTimer();
        challengeAdvanceTimerRef.current = window.setTimeout(() => {
          advanceOrFinishChallenge(nextIdx);
        }, 1150);
      } else {
        const nextLives = Math.max(0, challengeLives - 1);
        setChallengeStreak(0);
        setChallengeLives(nextLives);
        setChallengeWrongIds((prev) => {
          const next = new Set(prev);
          next.add(id);
          return next;
        });
        haptics.wrongTap();
        sceneManagerRef.current?.playWrongTone();

        if (nextLives <= 0) {
          setIsQuestionLocked(true);
          setChallengeRevealedId(currentQuestion.targetHotspotId);
          setChallengeFeedback({
            type: 'wrong',
            message:
              'Hết tim sinh tồn rồi! Xem kết quả và thử lại để phá kỷ lục nhé!',
          });
          clearChallengeAdvanceTimer();
          challengeAdvanceTimerRef.current = window.setTimeout(() => {
            finishChallenge();
          }, 1400);
        } else {
          setChallengeFeedback({
            type: 'wrong',
            message: `Chưa đúng rồi (còn ${nextLives} tim)! Gợi ý: ${currentQuestion.hint}`,
          });
        }
      }
      return;
    }

    // Normal exploration mode hotspot selection
    setSelectedHotspotId(id);
    if (id && soundEnabled && !isGuideOpen) {
      const hotspot = HOTSPOTS.find((h) => h.id === id);
      if (hotspot) {
        void voiceoverPlayer.play(tipVoiceId(hotspot.id), tipVoiceScript(hotspot));
      }
    } else if (!id && voiceoverState.stepId?.startsWith('meo-')) {
      voiceoverPlayer.stop();
    }
    if (id && !discoveredIds.has(id)) {
      const unlocked = updateProfileAndCheckBadges((prev) =>
        prev.discoveredHotspotIds.includes(id)
          ? prev
          : {
              ...prev,
              discoveredHotspotIds: [...prev.discoveredHotspotIds, id],
            }
      );
      if (unlocked.length === 0) {
        haptics.starEarned();
        sceneManagerRef.current?.playStarChime();
        showRewardToast('+1 Sao An Toàn! Con ghi nhớ thật giỏi!');
      }
    } else {
      haptics.tap();
      sceneManagerRef.current?.playUiClick(id ? 1.18 : 0.88);
    }

    if (id) {
      completeCurrentGuideStep('step-hotspot', 1650);
    }
  };

  const handleSpeedChange = (nextSpeed: number) => {
    setSpeed(nextSpeed);
    haptics.sliderTick();
    completeCurrentGuideStep('step-sliders');
  };

  const handleTurbulenceChange = (nextTurb: number) => {
    setTurbulence(nextTurb);
    haptics.sliderTick();
    completeCurrentGuideStep('step-sliders');
  };

  const handleTriggerRescue = (aimValue: number) => {
    setIsPaused(false);
    const res = sceneManagerRef.current?.triggerRescueThrow(
      aimValue,
      0.13,
      false
    );
    if (!res?.started) return;

    if (res.hit) {
      setLastRescueMissDirection(null);
      completeCurrentGuideStep('step-rescue', 2200);
    } else if (res.direction === 'short' || res.direction === 'far') {
      setLastRescueMissDirection(res.direction);
    }
  };

  const handleChallengeRescueThrow = (aimValue: number) => {
    if (
      challengeStatus !== 'playing' ||
      !currentQuestion ||
      currentQuestion.kind !== 'rescue-throw' ||
      isQuestionLocked
    ) {
      return;
    }

    setIsPaused(false);
    const res = sceneManagerRef.current?.triggerRescueThrow(
      aimValue,
      0.1,
      true
    );
    if (!res?.started) return;

    if (res.hit) {
      const elapsed = Math.max(0.2, questionDuration - timeLeft);
      const nextStreak = challengeStreak + 1;
      const earned = scoreRescueHit(timeLeft, challengeRescueAttempts);

      setIsQuestionLocked(true);
      setLastRescueMissDirection(null);
      setChallengeScore((prev) => prev + earned);
      setChallengeStreak(nextStreak);
      setChallengeCorrectCount((prev) => prev + 1);
      setReflexTimes((prev) => [...prev, elapsed]);
      setChallengeFeedback({
        type: 'correct',
        message: `Trúng đích! Phao rơi ngay tầm tay bạn! +${earned} điểm${
          challengeRescueAttempts === 0 ? ' (Chuẩn ngay lần đầu!)' : ''
        }`,
      });

      haptics.starEarned();
      sceneManagerRef.current?.playStarChime();

      const nextIdx = questionIndex + 1;
      clearChallengeAdvanceTimer();
      challengeAdvanceTimerRef.current = window.setTimeout(() => {
        advanceOrFinishChallenge(nextIdx);
      }, 1750);
    } else if (res.direction === 'short' || res.direction === 'far') {
      setLastRescueMissDirection(res.direction);
      setChallengeRescueAttempts((prev) => prev + 1);
      setChallengeStreak(0);
      setChallengeFeedback({
        type: 'wrong',
        message:
          res.direction === 'short'
            ? 'Ném hơi ngắn! Đợi dây kéo phao về rồi thử lại ngay!'
            : 'Ném quá tay rồi! Đợi dây kéo phao về rồi thử lại ngay!',
      });
    }
  };

  const handleResetRescue = () => {
    setLastRescueMissDirection(null);
    haptics.tap();
    sceneManagerRef.current?.playUiClick(0.92);
    sceneManagerRef.current?.resetRescue();
  };

  const handleToggleChallenge = () => {
    if (challengeStatus === 'idle') {
      startQuickChallenge();
    } else {
      exitQuickChallenge();
    }
  };

  const handleSaveLeaderboardRecord = (playerName: string) => {
    if (challengeCorrectCount <= 0 || avgReflexSec <= 0) return;
    const result = saveLeaderboardEntry({
      playerName,
      avgReflexSec,
      score: challengeScore,
      correctCount: challengeCorrectCount,
      totalQuestions: challengeQuestions.length || CHALLENGE_ROUND_COUNT,
    });
    setLeaderboardEntries(result.entries);
    setSavedRecordId(result.savedEntry.id);
    setSavedRank(result.rank);

    // Sync profile display name cleanly with the entered name
    updateProfileAndCheckBadges(
      (prev) => ({
        ...prev,
        playerName: result.savedEntry.playerName,
      }),
      { suppressToast: true }
    );

    if (result.rank === 1) {
      haptics.celebrate();
      sceneManagerRef.current?.playVictoryChime();
    } else {
      haptics.starEarned();
      sceneManagerRef.current?.playStarChime();
    }
  };

  const handleClearLeaderboard = () => {
    setLeaderboardEntries(clearLeaderboard());
    setSavedRecordId(null);
    setSavedRank(null);
    haptics.tap();
    sceneManagerRef.current?.playUiClick(0.9);
  };

  const handleUpdateProfileName = (name: string) => {
    updateProfileAndCheckBadges(
      (prev) => ({
        ...prev,
        playerName: name,
      }),
      { suppressToast: true }
    );
    haptics.tap();
    sceneManagerRef.current?.playUiClick(1.08);
  };

  const handleSelectProfileAvatar = (avatarId: ProfileAvatarId) => {
    updateProfileAndCheckBadges(
      (prev) => ({
        ...prev,
        avatarId,
      }),
      { suppressToast: true }
    );
    haptics.tap();
    sceneManagerRef.current?.playUiClick(1.12);
  };

  const openProfileModal = () => {
    voiceoverPlayer.stop();
    setIsGuideOpen(false);
    setIsLeaderboardOpen(false);
    setIsProfileOpen(true);
    haptics.tap();
    sceneManagerRef.current?.playUiClick(1.08);
  };

  const openLeaderboardModal = () => {
    voiceoverPlayer.stop();
    setIsGuideOpen(false);
    setIsProfileOpen(false);
    setIsLeaderboardOpen(true);
    haptics.tap();
    sceneManagerRef.current?.playUiClick(1.08);
  };

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#d6eaf6]">
      {/* Dedicated isolated WebGL canvas container with touch-none for smooth mobile OrbitControls */}
      <div
        ref={canvasMountRef}
        className="h-full w-full touch-none cursor-grab active:cursor-grabbing"
        aria-label="Khung cảnh mô phỏng 3D bể bơi sinh tồn Cá Voi Xanh"
      />

      {!sceneReady && !webglError && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#d6eaf6]"
        >
          <span aria-hidden="true" className="animate-bounce text-6xl">
            🐳
          </span>
          <span className="font-kid-display text-lg font-extrabold text-[#0369a1]">
            Cá Voi Xanh đang bơi tới...
          </span>
        </div>
      )}

      {/* Cheerful kid-friendly top header: single compact row on phones, full brand lockup on sm+ */}
      <header className="pointer-events-none fixed inset-x-2.5 top-[max(0.5rem,env(safe-area-inset-top))] z-20 flex items-center justify-between gap-1.5 sm:inset-x-auto sm:top-3.5 sm:left-3.5 sm:max-w-[calc(100vw-1.75rem)] sm:flex-wrap sm:justify-start sm:gap-2">
        <div className="pointer-events-auto inline-flex min-w-0 flex-1 items-center gap-2 rounded-2xl border-2 border-sky-300 bg-[#f4fbff]/96 px-2.5 py-1.5 shadow-[0_8px_24px_rgba(3,105,161,0.18)] sm:flex-initial sm:gap-2.5 sm:px-3 sm:py-2">
          {/* Clickable student mascot avatar opening Profile & Badges */}
          <button
            type="button"
            onClick={openProfileModal}
            title="Mở Hồ sơ học viên & Huy hiệu thành tựu"
            aria-label="Mở Hồ sơ học viên và Huy hiệu thành tựu"
            className={`btn-tactile flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-b-[3px] text-white ${activeAvatarMeta.bg} ${activeAvatarMeta.border}`}
          >
            <AvatarArtwork avatarId={userProfile.avatarId} className="h-6 w-6" />
          </button>

          <div className="min-w-0">
            <h1 className="font-kid-display truncate text-sm font-extrabold leading-tight tracking-tight text-[#082f49] sm:text-base">
              <span>CÁ VOI XANH</span>
              <span className="hidden sm:inline">
                {' '}
                — Mô Phỏng Kỹ Năng Bơi Sinh Tồn
              </span>
            </h1>
            <div className="mt-0.5 flex items-center gap-x-1.5 text-[11px] font-medium text-sky-900 sm:gap-x-2">
              <span className="truncate font-semibold text-[#0284c7]">
                {challengeStatus === 'playing'
                  ? 'Thử thách nhanh'
                  : activeSkillMeta.shortLabel}
                <span className="hidden sm:inline">
                  {challengeStatus === 'playing'
                    ? ' · Phản xạ sinh tồn'
                    : activeSkillMeta.fullTitle.replace(
                        activeSkillMeta.shortLabel,
                        ''
                      )}
                </span>
              </span>
              <span aria-hidden="true" className="text-sky-300">
                ·
              </span>
              <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-amber-600 sm:gap-1">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                <span className="font-mono-num">
                  {totalStarsEarned}/{TOTAL_SAFETY_STARS}
                </span>
                <span className="hidden sm:inline">Sao An Toàn</span>
              </span>
            </div>
          </div>
        </div>

        {/* Utility action buttons: compact 40x40 icon buttons on mobile, full text+icon buttons on sm+ */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Chế độ giáo viên: phải giữ nút ~1 giây để trẻ không vô tình bật */}
          <HoldButton
            onHoldComplete={() => {
              toggleTeacherMode();
              haptics.modeSwitch();
              sceneManagerRef.current?.playUiClick(1.2);
            }}
            ariaLabel={
              teacherMode
                ? 'Giữ để tắt chế độ giáo viên'
                : 'Giữ để bật chế độ giáo viên'
            }
            title="Giữ 1 giây để bật/tắt chế độ giáo viên"
            className={`btn-tactile font-kid-display pointer-events-auto flex h-10 min-w-10 items-center justify-center rounded-2xl border-2 border-b-[4px] px-2 text-xs font-bold shadow-[0_8px_20px_rgba(3,105,161,0.18)] whitespace-nowrap shrink-0 sm:h-auto sm:px-3 sm:py-2 ${
              teacherMode
                ? 'border-violet-700 bg-violet-500 text-white'
                : 'border-sky-300 bg-[#f4fbff]/96 text-sky-800 hover:bg-white'
            }`}
          >
            <span aria-hidden="true" className="text-base leading-none">
              🧑‍🏫
            </span>
            <span className="hidden lg:inline">
              {teacherMode ? 'Giáo viên' : 'Giữ: Giáo viên'}
            </span>
          </HoldButton>

          {/* Interactive Guided Tutorial launcher button */}
          <button
            type="button"
            onClick={() => {
              if (isGuideOpen) {
                closeInteractiveGuide();
              } else {
                openInteractiveGuide();
              }
            }}
            title="Mở hướng dẫn tương tác có giọng đọc tiếng Việt (Phím G)"
            aria-label="Hướng dẫn tương tác"
            className={`btn-tactile font-kid-display pointer-events-auto flex h-10 w-10 items-center justify-center gap-1.5 rounded-2xl border-2 border-b-[4px] text-xs font-bold shadow-[0_8px_20px_rgba(3,105,161,0.18)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-500 sm:h-auto sm:w-auto sm:px-3 sm:py-2 ${
              isGuideOpen
                ? 'border-[#0369a1] bg-[#0284c7] text-white'
                : 'border-sky-300 bg-[#f4fbff]/96 text-[#0369a1] hover:border-sky-400 hover:bg-white'
            }`}
          >
            <BookOpen className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">
              {isGuideOpen ? 'Đang hướng dẫn' : 'Hướng dẫn'}
            </span>
          </button>

          {/* User Profile & Achievement Badges button */}
          <button
            type="button"
            onClick={openProfileModal}
            title="Xem Hồ sơ học viên & bộ sưu tập Huy hiệu thành tựu"
            aria-label={`Huy hiệu thành tựu (${unlockedBadgeCount} trên ${ACHIEVEMENT_BADGES.length})`}
            className={`btn-tactile font-kid-display pointer-events-auto relative flex h-10 w-10 items-center justify-center gap-1.5 rounded-2xl border-2 border-b-[4px] text-xs font-bold shadow-[0_8px_20px_rgba(3,105,161,0.18)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-500 sm:h-auto sm:w-auto sm:px-3 sm:py-2 ${
              isProfileOpen
                ? 'border-emerald-700 bg-emerald-500 text-white'
                : 'border-emerald-300 bg-[#f4fbff]/96 text-emerald-800 hover:border-emerald-400 hover:bg-white'
            }`}
          >
            <Award className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Huy hiệu</span>
            <span className="font-mono-num hidden rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-800 sm:inline">
              {unlockedBadgeCount}/{ACHIEVEMENT_BADGES.length}
            </span>
            {unlockedBadgeCount > 0 && (
              <span className="font-mono-num absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[9px] font-extrabold text-white sm:hidden">
                {unlockedBadgeCount}
              </span>
            )}
          </button>

          {/* Top 5 Reflex Leaderboard button */}
          <button
            type="button"
            onClick={openLeaderboardModal}
            title="Xem Bảng thành tích Top 5 phản xạ nhanh nhất"
            aria-label="Bảng thành tích Top 5"
            className={`btn-tactile font-kid-display pointer-events-auto flex h-10 w-10 items-center justify-center gap-1.5 rounded-2xl border-2 border-b-[4px] text-xs font-bold shadow-[0_8px_20px_rgba(3,105,161,0.18)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-500 sm:h-auto sm:w-auto sm:px-3 sm:py-2 ${
              isLeaderboardOpen
                ? 'border-amber-600 bg-amber-400 text-amber-950'
                : 'border-amber-300 bg-[#fffbeb]/96 text-amber-900 hover:border-amber-400 hover:bg-white'
            }`}
          >
            <Trophy className="h-4 w-4 shrink-0 text-amber-600" />
            <span className="hidden sm:inline">Thành tích</span>
          </button>
        </div>
      </header>

      {/* Brief non-blocking kid reward celebration toast (only outside Quick Challenge) */}
      {rewardBanner && challengeStatus === 'idle' && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-[62px] z-30 flex justify-center px-3 sm:top-3.5 sm:px-4"
        >
          <div className="font-kid-display flex items-center gap-2 rounded-2xl border-2 border-amber-400 bg-[#fffbeb] px-3.5 py-2 text-xs font-bold text-amber-900 shadow-lg sm:px-4 sm:text-sm">
            <Star className="h-4 w-4 shrink-0 fill-amber-400 text-amber-500" />
            <span>{rewardBanner}</span>
          </div>
        </div>
      )}

      {/* WebGL recovery notice */}
      {webglError && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#f0f9ff]/95 p-6 text-center">
          <div className="max-w-md rounded-2xl border-2 border-sky-300 bg-white p-6 text-sm font-medium text-[#0c2d48] shadow-xl">
            {webglError}
          </div>
        </div>
      )}

      {/* Quick Challenge reflex quiz prompt & summary modal with Top 5 Leaderboard */}
      <QuickChallengeOverlay
        status={challengeStatus}
        currentQuestion={currentQuestion}
        questionIndex={questionIndex}
        totalQuestions={challengeQuestions.length}
        timeLeft={timeLeft}
        questionDuration={questionDuration}
        score={challengeScore}
        streak={challengeStreak}
        lives={challengeLives}
        maxLives={MAX_CHALLENGE_LIVES}
        correctCount={challengeCorrectCount}
        avgReflexSec={avgReflexSec}
        feedback={challengeFeedback}
        rescuePhase={rescuePhase}
        lastRescueMissDirection={lastRescueMissDirection}
        leaderboardEntries={leaderboardEntries}
        defaultPlayerName={userProfile.playerName}
        savedRecordId={savedRecordId}
        savedRank={savedRank}
        newlyUnlockedBadgeIds={challengeUnlockedBadges}
        isPromptSpeaking={isPromptSpeaking}
        onReplayPrompt={() => {
          if (!currentQuestion) return;
          haptics.tap();
          void voiceoverPlayer.play(currentQuestion.id, currentQuestion.prompt);
        }}
        onChallengeRescueThrow={handleChallengeRescueThrow}
        onSaveRecord={handleSaveLeaderboardRecord}
        onRestart={startQuickChallenge}
        onExit={exitQuickChallenge}
      />

      {/* Standalone Top 5 Reflex Leaderboard Modal */}
      <LeaderboardModal
        isOpen={isLeaderboardOpen}
        entries={leaderboardEntries}
        highlightedId={savedRecordId}
        onStartChallenge={startQuickChallenge}
        onClearLeaderboard={handleClearLeaderboard}
        onClose={() => {
          setIsLeaderboardOpen(false);
          haptics.tap();
        }}
      />

      {/* Student Profile & Achievement Badges Modal */}
      <ProfileBadgesModal
        isOpen={isProfileOpen}
        profile={userProfile}
        onUpdateName={handleUpdateProfileName}
        onSelectAvatar={handleSelectProfileAvatar}
        onOpenLeaderboard={openLeaderboardModal}
        onStartChallenge={startQuickChallenge}
        onClose={() => {
          setIsProfileOpen(false);
          haptics.tap();
        }}
      />

      {/* Step-by-step interactive hands-on guided tutorial card with Vietnamese voiceover */}
      <InteractiveGuideOverlay
        isOpen={isGuideOpen}
        stepIndex={guideStepIndex}
        completedStepIds={completedGuideStepIds}
        justCompletedCurrent={justCompletedGuideStep}
        voiceoverState={voiceoverState}
        autoVoiceEnabled={autoVoiceEnabled}
        onPlayVoiceover={() => {
          if (!currentGuideStep) return;
          haptics.tap();
          void voiceoverPlayer.play(
            currentGuideStep.id,
            currentGuideStep.voiceScript
          );
        }}
        onStopVoiceover={() => {
          haptics.tap();
          voiceoverPlayer.stop();
        }}
        onPlayBrowserFallback={() => {
          if (!currentGuideStep) return;
          haptics.tap();
          voiceoverPlayer.playBrowserSpeech(
            currentGuideStep.id,
            currentGuideStep.voiceScript
          );
        }}
        onToggleAutoVoice={() => {
          const next = !autoVoiceEnabled;
          setAutoVoiceEnabled(next);
          if (!next) {
            voiceoverPlayer.stop();
          }
          haptics.tap();
          sceneManagerRef.current?.playUiClick(1.04);
        }}
        onPrev={() => {
          haptics.tap();
          sceneManagerRef.current?.playUiClick(0.95);
          applyGuideStep(guideStepIndex - 1);
        }}
        onNext={() => {
          haptics.tap();
          sceneManagerRef.current?.playUiClick(1.06);
          applyGuideStep(guideStepIndex + 1);
        }}
        onJumpToStep={(idx) => {
          haptics.tap();
          sceneManagerRef.current?.playUiClick(1.02);
          applyGuideStep(idx);
        }}
        onLaunchChallenge={() => {
          startQuickChallenge();
        }}
        onClose={closeInteractiveGuide}
      />

      {/* Toggleable 3D floating educational hotspot labels with leader lines */}
      <HotspotOverlay
        mode={mode}
        visible={
          isChallengePlaying
            ? currentQuestion?.kind !== 'rescue-throw'
            : showHotspots
        }
        selectedHotspotId={selectedHotspotId}
        discoveredIds={discoveredIds}
        challengeActive={isChallengePlaying}
        challengeRevealedId={challengeRevealedId}
        challengeWrongIds={challengeWrongIds}
        highlightHotspots={currentGuideStep?.highlight === 'hotspots'}
        onSelectHotspot={handleSelectHotspot}
        onSpeakTip={handleSpeakTip}
        isTipSpeaking={
          !!selectedHotspotId &&
          voiceoverState.stepId === tipVoiceId(selectedHotspotId) &&
          voiceoverState.status !== 'idle' &&
          voiceoverState.status !== 'error'
        }
        registerHotspotHandle={registerHotspotHandle}
      />

      {/* Unified collapsible bottom control dock */}
      <ControlDock
        mode={mode}
        cameraPreset={cameraPreset}
        speed={speed}
        turbulence={turbulence}
        underwaterVisibility={underwaterVisibility}
        showHotspots={showHotspots}
        soundEnabled={soundEnabled}
        hapticsEnabled={hapticsEnabled}
        isPaused={isPaused}
        rescuePhase={rescuePhase}
        isCollapsed={isDockCollapsed}
        challengeActive={challengeStatus !== 'idle'}
        tutorialHighlight={currentGuideStep?.highlight ?? null}
        onModeChange={handleModeChange}
        onCameraPresetChange={handleCameraPresetChange}
        onSpeedChange={handleSpeedChange}
        onTurbulenceChange={handleTurbulenceChange}
        onToggleUnderwaterVisibility={() => {
          const next = !underwaterVisibility;
          setUnderwaterVisibility(next);
          if (next) {
            completeCurrentGuideStep('step-underwater');
            updateProfileAndCheckBadges((prev) =>
              prev.underwaterExplored
                ? prev
                : { ...prev, underwaterExplored: true }
            );
          }
          haptics.tap();
          sceneManagerRef.current?.playUiClick(1.1);
        }}
        onToggleHotspots={() => {
          setShowHotspots((prev) => {
            if (prev) setSelectedHotspotId(null);
            return !prev;
          });
          haptics.tap();
          sceneManagerRef.current?.playUiClick(1.0);
        }}
        onToggleSound={() => {
          setSoundEnabled((prev) => !prev);
          haptics.tap();
        }}
        onToggleHaptics={() => {
          setHapticsEnabled((prev) => !prev);
          sceneManagerRef.current?.playUiClick(1.06);
        }}
        onTogglePause={() => {
          setIsPaused((prev) => !prev);
          haptics.tap();
          sceneManagerRef.current?.playUiClick(0.95);
        }}
        onTriggerRescue={handleTriggerRescue}
        onResetRescue={handleResetRescue}
        lastRescueMissDirection={lastRescueMissDirection}
        onToggleCollapse={() => {
          setIsDockCollapsed((prev) => !prev);
          haptics.tap();
          sceneManagerRef.current?.playUiClick(0.9);
        }}
        onToggleChallenge={handleToggleChallenge}
        teacherMode={teacherMode}
        onToggleUnderwaterView={handleToggleUnderwaterView}
        onToggleSlowMotion={handleToggleSlowMotion}
        onToggleWaves={handleToggleWaves}
      />
    </main>
  );
}
