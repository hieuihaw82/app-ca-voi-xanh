import React, { useEffect, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Gauge,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Volume2,
  VolumeX,
  Waves,
  Zap,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  RESCUE_PHASE_TEXT,
  SKILL_MODES,
} from '../data/education';
import { TutorialHighlightTarget } from '../data/tutorialSteps';
import { PLAYABLE_LEVELS } from '../levels/levels';
import { CameraPreset, RescuePhase, SkillMode } from '../types';
import { BuoyAimMeter } from './BuoyAimMeter';

interface ControlDockProps {
  mode: SkillMode;
  cameraPreset: CameraPreset;
  speed: number;
  turbulence: number;
  underwaterVisibility: boolean;
  showHotspots: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  isPaused: boolean;
  rescuePhase: RescuePhase;
  isCollapsed: boolean;
  challengeActive: boolean;
  tutorialHighlight?: TutorialHighlightTarget | null;
  onModeChange: (mode: SkillMode) => void;
  onCameraPresetChange: (preset: CameraPreset) => void;
  onSpeedChange: (speed: number) => void;
  onTurbulenceChange: (turbulence: number) => void;
  onToggleUnderwaterVisibility: () => void;
  onToggleHotspots: () => void;
  onToggleSound: () => void;
  onToggleHaptics: () => void;
  onTogglePause: () => void;
  onTriggerRescue: (aimValue: number) => void;
  onResetRescue: () => void;
  onToggleCollapse: () => void;
  onToggleChallenge: () => void;
  lastRescueMissDirection?: 'short' | 'far' | null;
  /** Giao diện đầy đủ cho giáo viên; tắt thì chỉ còn nút to cho trẻ. */
  teacherMode: boolean;
  onToggleUnderwaterView: () => void;
  onToggleSlowMotion: () => void;
  onToggleWaves: () => void;
}

const SLOW_SPEED_THRESHOLD = 0.75;
const WAVY_THRESHOLD = 0.5;

const RESCUE_STEPS: { phase: RescuePhase; label: string }[] = [
  { phase: 'throwing', label: 'Ném phao' },
  { phase: 'grabbing', label: 'Bám phao' },
  { phase: 'pulling', label: 'Kéo vào bờ' },
  { phase: 'rescued', label: 'An toàn' },
];

const PHASE_ORDER: Record<RescuePhase, number> = {
  idle: -1,
  throwing: 0,
  missed: -1,
  grabbing: 1,
  pulling: 2,
  rescued: 3,
};

const MODE_BUTTON_THEMES: Record<
  SkillMode,
  { active: string; idle: string }
> = {
  'back-float': {
    active: 'bg-[#0284c7] border-[#0369a1] text-white',
    idle: 'bg-white border-sky-200 text-sky-900 hover:bg-sky-50 hover:border-sky-300',
  },
  'tread-water': {
    active: 'bg-[#0d9488] border-[#0f766e] text-white',
    idle: 'bg-white border-teal-200 text-teal-900 hover:bg-teal-50 hover:border-teal-300',
  },
  'indirect-rescue': {
    active: 'bg-[#ea580c] border-[#c2410c] text-white',
    idle: 'bg-white border-orange-200 text-orange-900 hover:bg-orange-50 hover:border-orange-300',
  },
};

export const ControlDock: React.FC<ControlDockProps> = ({
  mode,
  cameraPreset,
  speed,
  turbulence,
  underwaterVisibility,
  showHotspots,
  soundEnabled,
  hapticsEnabled,
  isPaused,
  rescuePhase,
  isCollapsed,
  challengeActive,
  tutorialHighlight = null,
  onModeChange,
  onCameraPresetChange,
  onSpeedChange,
  onTurbulenceChange,
  onToggleUnderwaterVisibility,
  onToggleHotspots,
  onToggleSound,
  onToggleHaptics,
  onTogglePause,
  onTriggerRescue,
  onResetRescue,
  onToggleCollapse,
  onToggleChallenge,
  lastRescueMissDirection = null,
  teacherMode,
  onToggleUnderwaterView,
  onToggleSlowMotion,
  onToggleWaves,
}) => {
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false);

  // Auto-open mobile settings drawer when Interactive Guide highlights sliders or underwater toggle
  useEffect(() => {
    if (tutorialHighlight === 'sliders' || tutorialHighlight === 'underwater') {
      setMobileSettingsOpen(true);
    }
  }, [tutorialHighlight]);

  const rescueMeta = RESCUE_PHASE_TEXT[rescuePhase];
  const currentStepIdx = PHASE_ORDER[rescuePhase];
  const isRescuePullingOrGrabbing =
    rescuePhase === 'grabbing' || rescuePhase === 'pulling';
  const showAimMeter =
    rescuePhase === 'idle' ||
    rescuePhase === 'throwing' ||
    rescuePhase === 'missed';
  const spotlightRing =
    'ring-2 ring-amber-400 ring-offset-2 ring-offset-[#f4fbff]';

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-20 justify-center px-2.5 sm:bottom-3 sm:px-3 ${
        challengeActive ? 'hidden md:flex' : 'flex'
      }`}
    >
      <div
        className="w-full max-w-[940px] transition-transform duration-300 ease-out will-change-transform"
        style={{
          transform: isCollapsed
            ? 'translate3d(0, calc(100% - 34px), 0)'
            : 'translate3d(0, 0, 0)',
        }}
      >
        {/* Cheerful top-center collapse/expand handle tab */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="btn-tactile pointer-events-auto flex min-h-[34px] items-center gap-1.5 rounded-t-xl border-2 border-b-0 border-sky-300 bg-[#f4fbff]/96 px-4 py-1 text-xs font-semibold text-[#0369a1] shadow-sm hover:bg-white focus-visible:outline-2 focus-visible:outline-sky-500"
            title="Phím tắt: H"
          >
            {isCollapsed ? (
              <>
                <ChevronUp className="h-4 w-4 text-[#0284c7]" />
                <span>Mở bảng điều khiển</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4 text-[#0284c7]" />
                <span>Thu gọn</span>
                <span className="hidden sm:inline">bảng điều khiển</span>
              </>
            )}
          </button>
        </div>

        {/* Bright, cheerful kid-friendly sunlit aquatic dock (zero backdrop-filter over WebGL) */}
        <div className="pointer-events-auto rounded-2xl border-2 border-sky-300 bg-[#f4fbff]/96 px-2.5 py-2 text-[#0c2d48] shadow-[0_14px_36px_rgba(3,105,161,0.22)] sm:px-3.5 sm:py-2.5">
          {/* Mode 3 Rescue Mission Bar with Interactive Buoy Aiming Meter */}
          {mode === 'indirect-rescue' && !challengeActive && (
            <div className="mb-2 flex flex-col gap-1.5 rounded-xl border border-orange-200 bg-[#fff7ed] px-2.5 py-2 sm:mb-2.5 sm:gap-2 sm:px-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                    <span
                      className={`font-kid-display text-xs font-bold sm:text-sm ${
                        rescuePhase === 'rescued'
                          ? 'text-emerald-700'
                          : rescuePhase === 'missed'
                          ? 'text-rose-700'
                          : 'text-[#c2410c]'
                      }`}
                    >
                      {rescueMeta.status}
                    </span>
                    <div className="hidden items-center gap-1.5 text-[11px] font-medium sm:flex">
                      {RESCUE_STEPS.map((step, i) => {
                        const done = currentStepIdx > i;
                        const current = currentStepIdx === i;
                        return (
                          <React.Fragment key={step.phase}>
                            <span
                              className={
                                current
                                  ? 'font-bold text-[#ea580c]'
                                  : done
                                  ? 'font-semibold text-emerald-600'
                                  : 'text-slate-400'
                              }
                            >
                              {i + 1}. {step.label}
                            </span>
                            {i < RESCUE_STEPS.length - 1 && (
                              <span className="text-orange-300">→</span>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </div>
                  {!showAimMeter && (
                    <p className="mt-0.5 truncate text-xs text-slate-700">
                      {rescueMeta.instruction}
                    </p>
                  )}
                </div>

                {!showAimMeter && (
                  <div className="flex shrink-0 items-center gap-2">
                    {isRescuePullingOrGrabbing && (
                      <button
                        type="button"
                        onClick={onResetRescue}
                        className="btn-tactile flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-b-[3px] border-sky-300 bg-white px-3 py-1.5 text-xs font-semibold text-sky-900 hover:bg-sky-50 whitespace-nowrap shrink-0 sm:min-h-0"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Làm lại</span>
                      </button>
                    )}
                    {rescuePhase === 'rescued' && (
                      <button
                        type="button"
                        onClick={onResetRescue}
                        className="btn-tactile font-kid-display flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-b-[4px] border-emerald-700 bg-emerald-500 px-4 py-1.5 text-sm font-bold text-white hover:bg-emerald-600 whitespace-nowrap shrink-0 sm:min-h-0"
                      >
                        <RotateCcw className="h-4 w-4" />
                        <span>Thực hiện lại</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {showAimMeter && (
                <BuoyAimMeter
                  rescuePhase={rescuePhase}
                  targetHalfWidth={0.13}
                  oscillationSpeed={2.35}
                  lastMissDirection={lastRescueMissDirection}
                  highlightButton={tutorialHighlight === 'rescue-throw'}
                  onThrow={onTriggerRescue}
                />
              )}
            </div>
          )}

          {!teacherMode && (
            <KidControls
              mode={mode}
              challengeActive={challengeActive}
              underwaterOn={cameraPreset === 'underwater' || underwaterVisibility}
              slowOn={speed < SLOW_SPEED_THRESHOLD}
              wavesOn={turbulence >= WAVY_THRESHOLD}
              soundEnabled={soundEnabled}
              tutorialHighlight={tutorialHighlight}
              onModeChange={onModeChange}
              onToggleChallenge={onToggleChallenge}
              onToggleUnderwaterView={onToggleUnderwaterView}
              onToggleSlowMotion={onToggleSlowMotion}
              onToggleWaves={onToggleWaves}
              onToggleSound={onToggleSound}
            />
          )}

          {teacherMode && (
            <>
          {/* Row 1: Horizontal-swipeable Skill Mode Tabs on mobile + Camera Presets & Mobile Settings trigger */}
          <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center md:justify-between">
            {/* Skill Mode Buttons + Quick Challenge CTA (smooth single-row horizontal swipe on phones) */}
            <div className="no-scrollbar -mx-0.5 flex items-center gap-1.5 overflow-x-auto px-0.5 pb-0.5 md:mx-0 md:overflow-visible md:p-0">
              <div
                role="tablist"
                aria-label="Chọn bài học kỹ năng bơi sinh tồn"
                className="flex items-center gap-1.5 shrink-0"
              >
                {SKILL_MODES.map((m, idx) => {
                  const active = !challengeActive && m.id === mode;
                  const theme = MODE_BUTTON_THEMES[m.id];
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => onModeChange(m.id)}
                      className={`btn-tactile font-kid-display min-h-[40px] rounded-xl border-2 border-b-[3px] px-2.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-500 sm:min-h-0 sm:text-[13px] ${
                        active ? theme.active : theme.idle
                      }`}
                    >
                      {idx + 1}. {m.shortLabel}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onToggleChallenge}
                className={`btn-tactile font-kid-display flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-b-[3px] px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-500 sm:min-h-0 sm:text-[13px] ${
                  challengeActive
                    ? 'border-amber-600 bg-amber-400 text-amber-950 shadow-sm'
                    : 'border-amber-400 bg-[#fffbeb] text-amber-900 hover:border-amber-500 hover:bg-amber-100'
                } ${tutorialHighlight === 'challenge' ? spotlightRing : ''}`}
              >
                <Zap className="h-3.5 w-3.5 fill-amber-500 text-amber-600" />
                <span>
                  {challengeActive ? 'Đang thử thách' : 'Thử thách'}
                  <span className="hidden sm:inline">
                    {challengeActive ? '' : ' nhanh'}
                  </span>
                </span>
              </button>
            </div>

            {/* Camera Presets + Mobile Quick Actions (Pause + Expand Sliders Drawer) */}
            <div className="flex items-center justify-between gap-1.5 md:justify-end">
              <div className="flex min-w-0 flex-1 items-center gap-1.5 md:flex-initial">
                <span className="hidden items-center gap-1 text-xs font-semibold text-sky-800 md:inline-flex">
                  <Camera className="h-3.5 w-3.5 text-[#0284c7]" />
                  <span>Góc nhìn</span>
                </span>
                <div className="grid flex-1 grid-cols-3 items-center gap-1 rounded-xl border border-sky-200 bg-[#e0f2fe]/80 p-1 md:flex md:flex-initial">
                  {CAMERA_PRESETS.map((preset) => {
                    const active = preset.id === cameraPreset;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onCameraPresetChange(preset.id)}
                        className={`btn-tactile min-h-[34px] rounded-lg px-2 py-1 text-center text-[11px] font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-500 sm:min-h-0 sm:px-2.5 sm:text-xs ${
                          active
                            ? 'bg-[#0284c7] text-white shadow-sm'
                            : 'text-sky-900 hover:bg-white/80'
                        } ${
                          tutorialHighlight === 'underwater' &&
                          preset.id === 'underwater'
                            ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-[#e0f2fe]'
                            : ''
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mobile-only compact Play/Pause & Settings Drawer toggle */}
              <div className="flex items-center gap-1 shrink-0 md:hidden">
                <button
                  type="button"
                  onClick={onTogglePause}
                  aria-label={isPaused ? 'Tiếp tục mô phỏng' : 'Tạm dừng mô phỏng'}
                  className={`btn-tactile flex h-[40px] w-[40px] items-center justify-center rounded-xl border-2 border-b-[3px] shrink-0 ${
                    isPaused
                      ? 'border-amber-500 bg-amber-400 text-amber-950'
                      : 'border-sky-300 bg-white text-[#0284c7]'
                  }`}
                >
                  {isPaused ? (
                    <Play className="h-4 w-4 fill-current" />
                  ) : (
                    <Pause className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setMobileSettingsOpen((prev) => !prev)}
                  aria-expanded={mobileSettingsOpen}
                  aria-label="Mở hoặc đóng bảng tùy chỉnh tốc độ và hiệu ứng"
                  className={`btn-tactile flex h-[40px] items-center gap-1 rounded-xl border-2 border-b-[3px] px-2.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                    mobileSettingsOpen
                      ? 'border-[#0369a1] bg-[#0284c7] text-white'
                      : 'border-sky-300 bg-white text-sky-900'
                  } ${
                    tutorialHighlight === 'sliders' && !mobileSettingsOpen
                      ? spotlightRing
                      : ''
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Cài đặt</span>
                </button>
              </div>
            </div>
          </div>

          {/* Row 2: Sliders & Feature Toggles (collapsible drawer on phones < md, always visible on md+) */}
          <div
            className={`${
              mobileSettingsOpen ? 'mt-2 flex' : 'hidden'
            } flex-col gap-2.5 border-t border-sky-200/90 pt-2.5 md:mt-2.5 md:flex md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-x-3 md:gap-y-2`}
          >
            {/* Desktop Play / Pause (mobile already has it in the compact bar above) */}
            <button
              type="button"
              onClick={onTogglePause}
              aria-label={isPaused ? 'Tiếp tục mô phỏng' : 'Tạm dừng mô phỏng'}
              title="Phím tắt: Space"
              className={`btn-tactile hidden h-8 items-center gap-1.5 rounded-xl border-2 border-b-[3px] px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 md:flex ${
                isPaused
                  ? 'border-amber-500 bg-amber-400 text-amber-950 hover:bg-amber-300'
                  : 'border-sky-300 bg-white text-sky-900 hover:bg-sky-50'
              }`}
            >
              {isPaused ? (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Chạy tiếp</span>
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5 text-[#0284c7]" />
                  <span>Tạm dừng</span>
                </>
              )}
            </button>

            {/* Sliders wrapper: stacked cleanly on mobile, side-by-side on sm+ */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:flex md:flex-1 md:items-center md:gap-3">
              {/* Speed Slider (0.2x - 1.5x) */}
              <label
                className={`flex min-w-[132px] flex-1 items-center gap-2 rounded-xl px-1.5 py-1 text-xs ${
                  tutorialHighlight === 'sliders'
                    ? 'bg-amber-50 ring-2 ring-amber-400'
                    : ''
                }`}
              >
                <span className="flex items-center gap-1 font-semibold text-sky-950 whitespace-nowrap shrink-0">
                  <Gauge className="h-3.5 w-3.5 text-[#0284c7]" />
                  <span>Tốc độ</span>
                </span>
                <input
                  type="range"
                  min={0.2}
                  max={1.5}
                  step={0.05}
                  value={speed}
                  onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
                  className="aqua-slider w-full"
                  aria-label="Tốc độ mô phỏng"
                />
                <span className="font-mono-num w-9 text-right text-xs font-bold text-[#0369a1] shrink-0">
                  {speed.toFixed(1)}x
                </span>
              </label>

              {/* Water Turbulence Slider */}
              <label
                className={`flex min-w-[132px] flex-1 items-center gap-2 rounded-xl px-1.5 py-1 text-xs ${
                  tutorialHighlight === 'sliders'
                    ? 'bg-amber-50 ring-2 ring-amber-400'
                    : ''
                }`}
              >
                <span className="flex items-center gap-1 font-semibold text-sky-950 whitespace-nowrap shrink-0">
                  <Waves className="h-3.5 w-3.5 text-[#0284c7]" />
                  <span>Gợn sóng</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={turbulence}
                  onChange={(e) =>
                    onTurbulenceChange(parseFloat(e.target.value))
                  }
                  className="aqua-slider w-full"
                  aria-label="Độ gợn sóng mặt nước"
                />
                <span className="font-mono-num w-9 text-right text-xs font-bold text-[#0369a1] shrink-0">
                  {Math.round(turbulence * 100)}%
                </span>
              </label>
            </div>

            {/* Interactive Feature Toggles (2x2 big touch grid on phones, inline strip on md+) */}
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 md:flex md:items-center md:shrink-0">
              <button
                type="button"
                role="switch"
                aria-checked={underwaterVisibility}
                onClick={onToggleUnderwaterVisibility}
                className={`btn-tactile flex min-h-[38px] items-center justify-center gap-1 rounded-xl border-2 border-b-[3px] px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 md:h-8 md:min-h-0 ${
                  underwaterVisibility
                    ? 'border-cyan-600 bg-cyan-500 text-white'
                    : 'border-sky-200 bg-white text-sky-900 hover:bg-sky-50'
                } ${tutorialHighlight === 'underwater' ? spotlightRing : ''}`}
              >
                {underwaterVisibility ? (
                  <Eye className="h-3.5 w-3.5" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                )}
                <span>Xuyên nước</span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={showHotspots}
                onClick={onToggleHotspots}
                className={`btn-tactile flex min-h-[38px] items-center justify-center gap-1 rounded-xl border-2 border-b-[3px] px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 md:h-8 md:min-h-0 ${
                  showHotspots
                    ? 'border-[#0369a1] bg-[#0284c7] text-white'
                    : 'border-sky-200 bg-white text-sky-900 hover:bg-sky-50'
                }`}
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>Nhãn 3D</span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={soundEnabled}
                onClick={onToggleSound}
                title="Âm thanh môi trường & hiệu ứng (Phím M)"
                aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                className={`btn-tactile flex min-h-[38px] items-center justify-center gap-1 rounded-xl border-2 border-b-[3px] px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 md:h-8 md:min-h-0 ${
                  soundEnabled
                    ? 'border-emerald-600 bg-emerald-500 text-white'
                    : 'border-slate-300 bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
              >
                {soundEnabled ? (
                  <Volume2 className="h-3.5 w-3.5" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
                <span className="md:hidden lg:inline">Âm thanh</span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={hapticsEnabled}
                onClick={onToggleHaptics}
                title="Phản hồi xúc giác rung nhẹ (Haptic)"
                aria-label={
                  hapticsEnabled
                    ? 'Tắt phản hồi xúc giác'
                    : 'Bật phản hồi xúc giác'
                }
                className={`btn-tactile flex min-h-[38px] items-center justify-center gap-1 rounded-xl border-2 border-b-[3px] px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 md:h-8 md:min-h-0 ${
                  hapticsEnabled
                    ? 'border-amber-500 bg-amber-400 text-amber-950'
                    : 'border-slate-300 bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span className="md:hidden lg:inline">Rung</span>
              </button>
            </div>
          </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

interface KidControlsProps {
  mode: SkillMode;
  challengeActive: boolean;
  underwaterOn: boolean;
  slowOn: boolean;
  wavesOn: boolean;
  soundEnabled: boolean;
  tutorialHighlight: TutorialHighlightTarget | null;
  onModeChange: (mode: SkillMode) => void;
  onToggleChallenge: () => void;
  onToggleUnderwaterView: () => void;
  onToggleSlowMotion: () => void;
  onToggleWaves: () => void;
  onToggleSound: () => void;
}

/** Thanh điều khiển cho trẻ: ít nút, nút to, có hình, không cần đọc nhiều. */
const KidControls: React.FC<KidControlsProps> = ({
  mode,
  challengeActive,
  underwaterOn,
  slowOn,
  wavesOn,
  soundEnabled,
  tutorialHighlight,
  onModeChange,
  onToggleChallenge,
  onToggleUnderwaterView,
  onToggleSlowMotion,
  onToggleWaves,
  onToggleSound,
}) => {
  const ring = 'ring-4 ring-amber-400 ring-offset-2 ring-offset-[#f4fbff]';
  const toggleClass = (on: boolean) =>
    `btn-tactile font-kid-display flex min-h-[52px] flex-col items-center justify-center gap-0 rounded-2xl border-2 border-b-[4px] px-2 py-1 text-[12px] font-bold leading-tight sm:min-h-[56px] sm:text-[13px] ${
      on
        ? 'border-[#0369a1] bg-[#0284c7] text-white'
        : 'border-sky-200 bg-white text-sky-900 hover:bg-sky-50'
    }`;

  return (
    <div className="flex flex-col gap-2 md:flex-row md:items-stretch">
      {/* Các màn chơi */}
      <div
        role="tablist"
        aria-label="Chọn màn chơi"
        className="grid flex-1 grid-cols-4 gap-1.5 md:gap-2"
      >
        {PLAYABLE_LEVELS.map((level) => {
          const skill = level.skillMode!;
          const active = !challengeActive && skill === mode;
          const theme = MODE_BUTTON_THEMES[skill];
          return (
            <button
              key={level.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onModeChange(skill)}
              className={`btn-tactile font-kid-display flex min-h-[64px] flex-col items-center justify-center gap-0.5 rounded-2xl border-2 border-b-[5px] px-1 py-1.5 text-center text-[12px] font-extrabold leading-tight sm:text-sm ${
                active ? theme.active : theme.idle
              }`}
            >
              <span aria-hidden="true" className="text-2xl leading-none sm:text-[28px]">
                {level.icon}
              </span>
              <span>{level.title}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={onToggleChallenge}
          className={`btn-tactile font-kid-display flex min-h-[64px] flex-col items-center justify-center gap-0.5 rounded-2xl border-2 border-b-[5px] px-1 py-1.5 text-center text-[12px] font-extrabold leading-tight sm:text-sm ${
            challengeActive
              ? 'border-amber-600 bg-amber-400 text-amber-950'
              : 'border-amber-400 bg-[#fffbeb] text-amber-900 hover:bg-amber-100'
          } ${tutorialHighlight === 'challenge' ? ring : ''}`}
        >
          <span aria-hidden="true" className="text-2xl leading-none sm:text-[28px]">
            ⚡
          </span>
          <span>{challengeActive ? 'Đang thi' : 'Thử thách'}</span>
        </button>
      </div>

      {/* Nút xem */}
      <div className="grid grid-cols-4 gap-1.5 md:w-[300px] md:gap-2">
        <button
          type="button"
          aria-pressed={underwaterOn}
          onClick={onToggleUnderwaterView}
          className={`${toggleClass(underwaterOn)} ${
            tutorialHighlight === 'underwater' ? ring : ''
          }`}
        >
          <span aria-hidden="true" className="text-xl leading-none">🤿</span>
          <span>Dưới nước</span>
        </button>
        <button
          type="button"
          aria-pressed={slowOn}
          onClick={onToggleSlowMotion}
          className={`${toggleClass(slowOn)} ${
            tutorialHighlight === 'sliders' ? ring : ''
          }`}
        >
          <span aria-hidden="true" className="text-xl leading-none">🐢</span>
          <span>Xem chậm</span>
        </button>
        <button
          type="button"
          aria-pressed={wavesOn}
          onClick={onToggleWaves}
          className={`${toggleClass(wavesOn)} ${
            tutorialHighlight === 'sliders' ? ring : ''
          }`}
        >
          <span aria-hidden="true" className="text-xl leading-none">🌊</span>
          <span>Có sóng</span>
        </button>
        <button
          type="button"
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
          onClick={onToggleSound}
          className={toggleClass(soundEnabled)}
        >
          <span aria-hidden="true" className="text-xl leading-none">
            {soundEnabled ? '🔊' : '🔇'}
          </span>
          <span>{soundEnabled ? 'Có tiếng' : 'Tắt tiếng'}</span>
        </button>
      </div>
    </div>
  );
};
