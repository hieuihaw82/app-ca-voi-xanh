import React, { useEffect, useRef } from 'react';
import { Crosshair, LifeBuoy, RotateCcw } from 'lucide-react';
import { RescuePhase } from '../types';

interface BuoyAimMeterProps {
  rescuePhase: RescuePhase;
  targetHalfWidth?: number; // default 0.13 (26% total width); challenge uses 0.10 (20%)
  oscillationSpeed?: number; // radians/sec (default 2.35; challenge uses 3.35)
  lastMissDirection?: 'short' | 'far' | null;
  highlightButton?: boolean;
  compact?: boolean;
  onThrow: (aimValue: number) => void;
}

export const BuoyAimMeter: React.FC<BuoyAimMeterProps> = ({
  rescuePhase,
  targetHalfWidth = 0.13,
  oscillationSpeed = 2.35,
  lastMissDirection = null,
  highlightButton = false,
  compact = false,
  onThrow,
}) => {
  const needleRef = useRef<HTMLDivElement | null>(null);
  const aimValueRef = useRef<number>(0.15);
  const phaseAngleRef = useRef<number>(0);

  const isAimingActive = rescuePhase === 'idle';
  const isReelingBack = rescuePhase === 'missed';
  const isFlying = rescuePhase === 'throwing';

  useEffect(() => {
    if (!isAimingActive) return;

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      phaseAngleRef.current += dt * oscillationSpeed;
      // Smooth sine-wave sweep from 0.04 to 0.96 so edge turnaround feels natural
      const val = 0.5 + Math.sin(phaseAngleRef.current) * 0.46;
      aimValueRef.current = val;
      if (needleRef.current) {
        needleRef.current.style.left = `${(val * 100).toFixed(2)}%`;
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isAimingActive, oscillationSpeed]);

  const handleThrowAction = () => {
    if (!isAimingActive) return;
    onThrow(aimValueRef.current);
  };

  const handleTouchPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'touch' && isAimingActive) {
      e.preventDefault();
      onThrow(aimValueRef.current);
    }
  };

  const targetLeftPct = (0.5 - targetHalfWidth) * 100;
  const targetWidthPct = targetHalfWidth * 2 * 100;

  return (
    <div
      className={`flex flex-col gap-2 ${
        compact ? 'w-full' : 'w-full sm:flex-row sm:items-center sm:gap-3'
      }`}
    >
      {/* Interactive Aiming Track */}
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center justify-between text-[11px] font-semibold">
          <span className="text-rose-600">Quá gần</span>
          <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
            <Crosshair className="h-3.5 w-3.5 text-emerald-600" />
            <span>Canh đúng chỗ người bị nạn</span>
          </span>
          <span className="text-rose-600">Quá xa</span>
        </div>

        <button
          type="button"
          onPointerDown={handleTouchPointerDown}
          onClick={handleThrowAction}
          disabled={!isAimingActive}
          aria-label="Thanh canh ném phao cứu sinh - nhấn khi kim ở vùng xanh lá"
          className={`relative block w-full overflow-hidden rounded-xl border-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-orange-500 ${
            compact ? 'h-10 sm:h-8' : 'h-10 sm:h-7'
          } ${
            isReelingBack
              ? 'cursor-wait border-rose-400 bg-rose-100'
              : isFlying
              ? 'cursor-wait border-amber-400 bg-amber-50'
              : 'cursor-pointer border-orange-300 bg-gradient-to-r from-rose-200 via-amber-100 to-rose-200 hover:border-orange-400'
          }`}
        >
          {/* Green Sweet-Spot Target Zone (Person in distress) */}
          <div
            className="pointer-events-none absolute inset-y-0 border-x-2 border-emerald-600 bg-emerald-400/85"
            style={{
              left: `${targetLeftPct}%`,
              width: `${targetWidthPct}%`,
            }}
          >
            {/* Exact center bullseye tick */}
            <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-white/90" />
          </div>

          {/* 60fps Oscillating Buoy Pointer */}
          <div
            ref={needleRef}
            className="pointer-events-none absolute top-0 bottom-0 -translate-x-1/2 will-change-[left]"
            style={{ left: `${(aimValueRef.current * 100).toFixed(2)}%` }}
          >
            <div className="flex h-full items-center justify-center">
              <div className="h-full w-1.5 rounded-full border border-white bg-[#ea580c] shadow-[0_0_8px_rgba(234,88,12,0.7)]" />
              <div className="absolute flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#f97316] text-white shadow-md sm:h-5 sm:w-5">
                <LifeBuoy className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
              </div>
            </div>
          </div>
        </button>

        {/* Directional miss coaching cue */}
        {isReelingBack && (
          <div className="mt-1 text-[11px] font-bold text-rose-700">
            {lastMissDirection === 'short'
              ? 'Phao rơi quá gần bờ! Đang kéo phao về để con ném lại...'
              : 'Phao bay quá xa bạn rồi! Đang kéo phao về để con ném lại...'}
          </div>
        )}
      </div>

      {/* Tactile Throw Action Button (44px+ minimum height for thumb ergonomics) */}
      <button
        type="button"
        onPointerDown={handleTouchPointerDown}
        onClick={handleThrowAction}
        disabled={!isAimingActive}
        className={`btn-tactile font-kid-display flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border-2 border-b-[4px] px-4 py-2 text-sm font-bold whitespace-nowrap shrink-0 sm:min-h-0 ${
          isAimingActive
            ? 'border-[#c2410c] bg-[#f97316] text-white shadow-sm hover:bg-[#ea580c]'
            : 'cursor-not-allowed border-slate-300 bg-slate-200 text-slate-500'
        } ${
          highlightButton && isAimingActive
            ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-[#fff7ed]'
            : ''
        }`}
      >
        {isReelingBack ? (
          <>
            <RotateCcw className="h-4 w-4 animate-spin" />
            <span>Đang kéo phao...</span>
          </>
        ) : isFlying ? (
          <>
            <LifeBuoy className="h-4 w-4" />
            <span>Đang bay...</span>
          </>
        ) : lastMissDirection ? (
          <>
            <LifeBuoy className="h-4 w-4" />
            <span>Ném lại ngay!</span>
          </>
        ) : (
          <>
            <LifeBuoy className="h-4 w-4" />
            <span>Ném phao cứu sinh!</span>
          </>
        )}
      </button>
    </div>
  );
};
