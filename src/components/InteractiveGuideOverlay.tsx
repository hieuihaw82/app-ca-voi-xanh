import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Hand,
  Loader2,
  Square,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { TUTORIAL_STEPS } from '../data/tutorialSteps';
import { VoiceoverState } from '../utils/voiceoverPlayer';

interface InteractiveGuideOverlayProps {
  isOpen: boolean;
  stepIndex: number;
  completedStepIds: Set<string>;
  justCompletedCurrent: boolean;
  voiceoverState: VoiceoverState;
  autoVoiceEnabled: boolean;
  onPlayVoiceover: () => void;
  onStopVoiceover: () => void;
  onPlayBrowserFallback: () => void;
  onToggleAutoVoice: () => void;
  onPrev: () => void;
  onNext: () => void;
  onJumpToStep: (idx: number) => void;
  onLaunchChallenge: () => void;
  onClose: () => void;
}

export const InteractiveGuideOverlay: React.FC<
  InteractiveGuideOverlayProps
> = ({
  isOpen,
  stepIndex,
  completedStepIds,
  justCompletedCurrent,
  voiceoverState,
  autoVoiceEnabled,
  onPlayVoiceover,
  onStopVoiceover,
  onPlayBrowserFallback,
  onToggleAutoVoice,
  onPrev,
  onNext,
  onJumpToStep,
  onLaunchChallenge,
  onClose,
}) => {
  const [mobileMinimized, setMobileMinimized] = useState(false);

  if (!isOpen) return null;

  const step = TUTORIAL_STEPS[stepIndex];
  if (!step) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TUTORIAL_STEPS.length - 1;
  const isStepDone = justCompletedCurrent || completedStepIds.has(step.id);
  const isThisStepLoading =
    voiceoverState.status === 'loading' && voiceoverState.stepId === step.id;
  const isThisStepPlaying =
    voiceoverState.status === 'playing' && voiceoverState.stepId === step.id;
  const isThisStepError =
    voiceoverState.status === 'error' && voiceoverState.stepId === step.id;
  const supportsBrowserSpeech =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  return (
    <aside
      role="dialog"
      aria-label="Hướng dẫn tương tác cùng Cá Voi Xanh"
      className="pointer-events-auto fixed inset-x-2.5 top-[calc(max(0.5rem,env(safe-area-inset-top))+54px)] z-20 max-h-[46dvh] overflow-y-auto rounded-2xl border-2 border-[#38bdf8] bg-[#f8fdff]/96 p-3 text-[#0c2d48] shadow-[0_14px_36px_rgba(3,105,161,0.24)] sm:inset-x-auto sm:top-[78px] sm:left-3.5 sm:max-h-none sm:w-[378px] sm:p-4"
    >
      {/* Header row with step counter, mobile minimize toggle & close button */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-b-[3px] border-[#0369a1] bg-[#0284c7] text-white">
            <Compass className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0284c7]">
              <span>Hướng dẫn</span>
              <span aria-hidden="true" className="text-sky-300">
                ·
              </span>
              <span className="font-mono-num text-slate-600">
                Bước {stepIndex + 1}/{TUTORIAL_STEPS.length}
              </span>
            </div>
            <h2 className="font-kid-display truncate text-sm font-extrabold leading-tight text-[#082f49] sm:text-base">
              {step.title}
            </h2>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setMobileMinimized((prev) => !prev)}
            aria-label={mobileMinimized ? 'Mở rộng hướng dẫn' : 'Thu gọn hướng dẫn'}
            className="btn-tactile flex h-8 w-8 items-center justify-center rounded-lg border border-sky-200 bg-white text-sky-700 hover:bg-sky-50 sm:hidden"
          >
            {mobileMinimized ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronUp className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hướng dẫn tương tác"
            className="btn-tactile flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-200 bg-white text-slate-600 hover:bg-sky-50 hover:text-slate-900 sm:h-7 sm:w-7"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Collapsible body on small phones so kids can peek at the 3D swimmer anytime */}
      <div className={mobileMinimized ? 'hidden sm:block' : 'block'}>
        {/* Clickable step progress dots */}
        <div className="mt-2 flex items-center gap-1.5 sm:mt-2.5">
          {TUTORIAL_STEPS.map((s, idx) => {
            const done = completedStepIds.has(s.id);
            const current = idx === stepIndex;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onJumpToStep(idx)}
                aria-label={`Chuyển đến bước ${idx + 1}: ${s.title}`}
                className="flex flex-1 items-center py-1"
              >
                <span
                  className={`block h-2 w-full rounded-full transition-colors ${
                    current
                      ? 'bg-[#0284c7]'
                      : done
                      ? 'bg-emerald-400 hover:bg-emerald-500'
                      : 'bg-sky-200 hover:bg-sky-300'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Vietnamese Voiceover Audio Strip for young learners */}
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-[#e0f2fe]/70 px-2.5 py-1.5 sm:mt-2 sm:py-2">
          <div className="flex min-w-0 items-center gap-2">
            {isThisStepPlaying ? (
              <button
                type="button"
                onClick={onStopVoiceover}
                className="btn-tactile flex min-h-[34px] items-center gap-1.5 rounded-lg border border-b-[2px] border-rose-600 bg-rose-500 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-600 whitespace-nowrap shrink-0 sm:min-h-0"
              >
                <Square className="h-3 w-3 fill-current" />
                <span>Dừng đọc</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onPlayVoiceover}
                disabled={isThisStepLoading}
                className="btn-tactile flex min-h-[34px] items-center gap-1.5 rounded-lg border border-b-[2px] border-[#0369a1] bg-[#0284c7] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#0369a1] disabled:opacity-70 whitespace-nowrap shrink-0 sm:min-h-0"
              >
                {isThisStepLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Đang tải giọng...</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Nghe cô đọc</span>
                  </>
                )}
              </button>
            )}

            <span className="truncate text-[11px] font-semibold text-sky-900">
              {isThisStepPlaying
                ? 'Đang phát lời thoại'
                : isThisStepLoading
                ? 'Chuẩn bị lời thoại...'
                : 'Lời thoại hướng dẫn'}
            </span>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={autoVoiceEnabled}
            onClick={onToggleAutoVoice}
            title="Tự động đọc lời thoại khi chuyển bước"
            className={`btn-tactile flex min-h-[32px] items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 sm:min-h-0 ${
              autoVoiceEnabled
                ? 'border-emerald-500 bg-emerald-500 text-white'
                : 'border-sky-200 bg-white text-slate-600 hover:bg-sky-50'
            }`}
          >
            {autoVoiceEnabled ? (
              <Volume2 className="h-3 w-3" />
            ) : (
              <VolumeX className="h-3 w-3" />
            )}
            <span>Tự đọc</span>
          </button>
        </div>

        {/* Transparent audio error banner + optional browser speech fallback */}
        {isThisStepError && voiceoverState.errorMessage && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-medium text-rose-800">
            <span className="flex-1">{voiceoverState.errorMessage}</span>
            {supportsBrowserSpeech && (
              <button
                type="button"
                onClick={onPlayBrowserFallback}
                className="btn-tactile rounded-lg border border-rose-300 bg-white px-2 py-0.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100 whitespace-nowrap shrink-0"
              >
                Đọc bằng máy
              </button>
            )}
          </div>
        )}

        {/* Friendly coaching instruction */}
        <p className="mt-2 text-xs leading-relaxed text-slate-700 sm:mt-2.5 sm:text-[13px]">
          {step.instruction}
        </p>

        {/* Live interactive action verification banner */}
        <div
          role="status"
          aria-live="polite"
          className={`mt-2.5 flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-semibold sm:mt-3 ${
            isStepDone
              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
              : 'border-amber-300 bg-[#fffbeb] text-amber-950'
          }`}
        >
          {isStepDone ? (
            <>
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>Tuyệt vời! Con đã thực hiện thành công bước này!</span>
            </>
          ) : (
            <>
              <Hand className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>Thực hành: {step.taskCue}</span>
            </>
          )}
        </div>

        {/* Navigation & Final CTA row */}
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-sky-200/80 pt-2.5 sm:mt-3.5">
          <button
            type="button"
            onClick={onPrev}
            disabled={isFirst}
            className={`btn-tactile flex min-h-[38px] items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold sm:min-h-0 sm:px-2.5 ${
              isFirst
                ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                : 'border-sky-200 bg-white text-sky-900 hover:bg-sky-50'
            }`}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Trước</span>
          </button>

          {isLast ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onClose}
                className="btn-tactile min-h-[38px] rounded-xl border border-sky-200 bg-white px-3 py-1.5 text-xs font-semibold text-sky-900 hover:bg-sky-50 sm:min-h-0"
              >
                Hoàn thành
              </button>
              <button
                type="button"
                onClick={onLaunchChallenge}
                className="btn-tactile font-kid-display flex min-h-[38px] items-center gap-1 rounded-xl border-2 border-b-[3px] border-[#c2410c] bg-[#f97316] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#ea580c] sm:min-h-0"
              >
                <Zap className="h-3.5 w-3.5 fill-amber-200" />
                <span>Thử thách ngay!</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onNext}
              className="btn-tactile flex min-h-[38px] items-center gap-1 rounded-xl border border-b-[2px] border-[#0369a1] bg-[#0284c7] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0369a1] sm:min-h-0"
            >
              <span>{isStepDone ? 'Bước tiếp theo' : 'Bỏ qua bước'}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};

