import React, { useMemo } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { HOTSPOTS } from '../data/education';
import { HotspotInfo, SkillMode } from '../types';

export interface HotspotDomHandle {
  labelEl: HTMLDivElement | null;
  lineEl: SVGLineElement | null;
  dotEl: SVGCircleElement | null;
}

interface HotspotOverlayProps {
  mode: SkillMode;
  visible: boolean;
  selectedHotspotId: string | null;
  discoveredIds: Set<string>;
  challengeActive: boolean;
  challengeRevealedId: string | null;
  challengeWrongIds: Set<string>;
  highlightHotspots?: boolean;
  onSelectHotspot: (id: string | null) => void;
  /** Đọc to mẹo của nhãn đang mở (cho trẻ chưa đọc thạo). */
  onSpeakTip: (id: string) => void;
  isTipSpeaking: boolean;
  registerHotspotHandle: (
    id: string,
    part: keyof HotspotDomHandle,
    el: HTMLDivElement | SVGLineElement | SVGCircleElement | null
  ) => void;
}

export const HotspotOverlay: React.FC<HotspotOverlayProps> = ({
  mode,
  visible,
  selectedHotspotId,
  discoveredIds,
  challengeActive,
  challengeRevealedId,
  challengeWrongIds,
  highlightHotspots = false,
  onSelectHotspot,
  onSpeakTip,
  isTipSpeaking,
  registerHotspotHandle,
}) => {
  const activeHotspots = useMemo(
    () => HOTSPOTS.filter((h) => h.mode === mode),
    [mode]
  );

  const selectedIndex = useMemo(
    () => activeHotspots.findIndex((h) => h.id === selectedHotspotId),
    [activeHotspots, selectedHotspotId]
  );

  const selectedHotspot: HotspotInfo | null =
    !challengeActive && selectedIndex >= 0
      ? activeHotspots[selectedIndex]
      : null;

  if (!visible) return null;

  const handleStep = (delta: number) => {
    if (activeHotspots.length === 0) return;
    const nextIdx =
      (selectedIndex + delta + activeHotspots.length) % activeHotspots.length;
    onSelectHotspot(activeHotspots[nextIdx].id);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Crisp SVG leader lines + anchor pin dots connecting exact 3D body points to offset labels */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        {activeHotspots.map((hotspot) => {
          const isSelected = !challengeActive && hotspot.id === selectedHotspotId;
          const isDone = !challengeActive && discoveredIds.has(hotspot.id);
          const isChallengeCorrect =
            challengeActive && challengeRevealedId === hotspot.id;
          const isChallengeWrong =
            challengeActive && challengeWrongIds.has(hotspot.id);

          let lineStroke = 'rgba(255, 255, 255, 0.92)';
          let dotFill = '#0284c7';
          if (challengeActive) {
            if (isChallengeCorrect) {
              lineStroke = '#10b981';
              dotFill = '#10b981';
            } else if (isChallengeWrong) {
              lineStroke = '#fb7185';
              dotFill = '#f43f5e';
            } else {
              lineStroke = '#fbbf24';
              dotFill = '#f59e0b';
            }
          } else if (isSelected) {
            lineStroke = '#f97316';
            dotFill = '#f97316';
          } else if (isDone) {
            lineStroke = '#10b981';
            dotFill = '#10b981';
          }

          return (
            <g key={`geo-${hotspot.id}`}>
              <line
                ref={(el) => registerHotspotHandle(hotspot.id, 'lineEl', el)}
                x1={-999}
                y1={-999}
                x2={-999}
                y2={-999}
                stroke={lineStroke}
                strokeWidth={isSelected || isChallengeCorrect ? 2.6 : 1.9}
                strokeDasharray={
                  isSelected || isChallengeCorrect ? undefined : '4 3'
                }
                style={{ opacity: 0 }}
              />
              <circle
                ref={(el) => registerHotspotHandle(hotspot.id, 'dotEl', el)}
                cx={-999}
                cy={-999}
                r={isSelected || isChallengeCorrect ? 6.5 : 5}
                fill={dotFill}
                stroke="#ffffff"
                strokeWidth={2.5}
                style={{ opacity: 0 }}
              />
            </g>
          );
        })}
      </svg>

      {/* Cheerful kid-friendly floating 3D hotspot pins (adapts seamlessly to Quick Challenge reflex mode) */}
      {activeHotspots.map((hotspot, idx) => {
        const isSelected = !challengeActive && hotspot.id === selectedHotspotId;
        const isDone = !challengeActive && discoveredIds.has(hotspot.id);
        const isChallengeCorrect =
          challengeActive && challengeRevealedId === hotspot.id;
        const isChallengeWrong =
          challengeActive && challengeWrongIds.has(hotspot.id);

        let btnClasses =
          'border-sky-300 bg-white/95 text-[#0c2d48] hover:border-sky-500 hover:bg-[#f0f9ff]';
        let badgeClasses = 'bg-[#0284c7] text-white';

        if (challengeActive) {
          if (isChallengeCorrect) {
            btnClasses = 'border-emerald-600 bg-emerald-500 text-white';
            badgeClasses = 'bg-white text-emerald-600';
          } else if (isChallengeWrong) {
            btnClasses =
              'border-rose-400 bg-rose-50/95 text-rose-800 opacity-75';
            badgeClasses = 'bg-rose-500 text-white';
          } else {
            btnClasses =
              'border-amber-400 bg-[#fffdf5]/96 text-[#0c2d48] hover:border-orange-500 hover:bg-amber-50';
            badgeClasses = 'bg-amber-500 text-white';
          }
        } else if (isSelected) {
          btnClasses = 'border-[#ea580c] bg-[#f97316] text-white';
          badgeClasses = 'bg-white text-[#ea580c]';
        } else if (isDone) {
          btnClasses =
            'border-emerald-400 bg-[#ecfdf5]/96 text-emerald-950 hover:border-emerald-500';
          badgeClasses = 'bg-emerald-500 text-white';
        }

        return (
          <div
            key={hotspot.id}
            ref={(el) => registerHotspotHandle(hotspot.id, 'labelEl', el)}
            className="pointer-events-auto absolute top-0 left-0 will-change-transform"
            style={{ opacity: 0, transform: 'translate3d(-999px, -999px, 0)' }}
          >
            <button
              type="button"
              onClick={() =>
                onSelectHotspot(
                  challengeActive ? hotspot.id : isSelected ? null : hotspot.id
                )
              }
              className={`btn-tactile group flex min-h-[34px] items-center gap-1 rounded-xl border-2 border-b-[3px] px-2 py-1 text-left text-[11px] font-semibold shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 sm:min-h-0 sm:gap-1.5 sm:px-2.5 sm:text-xs ${btnClasses} ${
                highlightHotspots && !challengeActive && !isSelected
                  ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-white'
                  : ''
              }`}
              aria-expanded={!challengeActive ? isSelected : undefined}
            >
              <span
                aria-hidden="true"
                className={`relative flex shrink-0 items-center justify-center rounded-lg leading-none ${
                  challengeActive ? 'h-8 w-8 text-xl' : 'h-6 w-6 text-base'
                } ${badgeClasses}`}
              >
                {hotspot.icon}
                {(isChallengeCorrect || (isDone && !isSelected)) && (
                  <span className="absolute -right-1.5 -bottom-1.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-emerald-500 text-white">
                    <Check className="h-2.5 w-2.5 stroke-[4]" />
                  </span>
                )}
              </span>
              <span
                className={`max-w-[116px] truncate sm:max-w-none ${
                  challengeActive ? 'text-[13px] font-bold sm:text-sm' : ''
                }`}
              >
                {hotspot.label}
              </span>
            </button>
          </div>
        );
      })}

      {/* Friendly "Cá Voi Xanh mách nhỏ" safety tip popover card (hidden during Quick Challenge) */}
      {selectedHotspot && (
        <div
          role="dialog"
          aria-label={selectedHotspot.title}
          className="pointer-events-auto fixed inset-x-2.5 top-[calc(max(0.5rem,env(safe-area-inset-top))+54px)] z-20 max-h-[45dvh] overflow-y-auto rounded-2xl border-2 border-sky-300 bg-[#f8fdff]/96 p-3.5 text-[#0c2d48] shadow-[0_14px_34px_rgba(3,105,161,0.25)] sm:inset-x-auto sm:top-[78px] sm:right-3.5 sm:max-h-none sm:w-[350px] sm:p-4 xl:top-3.5"
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0284c7]">
                <span>Cá Voi Xanh mách nhỏ</span>
                <span aria-hidden="true" className="text-sky-300">
                  ·
                </span>
                <span className="font-mono-num text-slate-500">
                  Điểm {selectedIndex + 1}/{activeHotspots.length}
                </span>
              </div>
              <h3 className="font-kid-display mt-0.5 text-base font-bold leading-snug text-[#082f49] sm:text-[17px]">
                {selectedHotspot.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onSelectHotspot(null)}
              aria-label="Đóng hướng dẫn"
              className="btn-tactile flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-sky-500 sm:h-8 sm:w-8"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onSpeakTip(selectedHotspot.id)}
            className={`btn-tactile font-kid-display mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border-2 border-b-[4px] px-3 py-1.5 text-sm font-bold ${
              isTipSpeaking
                ? 'border-emerald-700 bg-emerald-500 text-white'
                : 'border-[#0369a1] bg-[#0284c7] text-white hover:bg-[#0369a1]'
            }`}
          >
            <Volume2 className="h-5 w-5" />
            <span>{isTipSpeaking ? 'Cá Voi Xanh đang đọc...' : 'Nghe Cá Voi Xanh đọc'}</span>
          </button>

          <p className="mt-2 text-xs leading-relaxed text-slate-700 sm:mt-2.5 sm:text-[13px]">
            {selectedHotspot.tip}
          </p>

          <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-300/80 bg-[#fffbeb] px-3 py-2 text-xs font-medium text-amber-950 sm:mt-3">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
            <span>{selectedHotspot.keyAction}</span>
          </div>

          {activeHotspots.length > 1 && (
            <div className="mt-2.5 flex items-center justify-between border-t border-sky-200/80 pt-2.5 sm:mt-3">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                className="btn-tactile flex min-h-[38px] items-center gap-1 rounded-xl border border-sky-200 bg-white px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-50 sm:min-h-0 sm:px-2.5"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Điểm trước</span>
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                className="btn-tactile flex min-h-[38px] items-center gap-1 rounded-xl border border-b-[2px] border-[#0369a1] bg-[#0284c7] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0369a1] sm:min-h-0 sm:px-3"
              >
                <span>Điểm tiếp theo</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
