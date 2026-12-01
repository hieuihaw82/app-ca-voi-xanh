import React, { useEffect, useRef, useState } from 'react';

interface HoldButtonProps {
  /** Thời gian phải giữ (ms) trước khi kích hoạt. */
  holdMs?: number;
  onHoldComplete: () => void;
  className?: string;
  title?: string;
  ariaLabel: string;
  children: React.ReactNode;
}

/**
 * Nút phải giữ một lúc mới kích hoạt, dùng cho chế độ giáo viên để trẻ
 * không vô tình bật. Bàn phím: giữ Enter / Space cũng được.
 */
export const HoldButton: React.FC<HoldButtonProps> = ({
  holdMs = 1200,
  onHoldComplete,
  className = '',
  title,
  ariaLabel,
  children,
}) => {
  const [progress, setProgress] = useState(0);
  const frameRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);

  const cancel = () => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    startRef.current = null;
    setProgress(0);
  };

  const begin = () => {
    if (startRef.current !== null) return;
    startRef.current = performance.now();
    const tick = (now: number) => {
      if (startRef.current === null) return;
      const p = Math.min(1, (now - startRef.current) / holdMs);
      setProgress(p);
      if (p >= 1) {
        cancel();
        onHoldComplete();
        return;
      }
      frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => cancel, []);

  return (
    <button
      type="button"
      title={title}
      aria-label={ariaLabel}
      onPointerDown={begin}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          begin();
        }
      }}
      onKeyUp={cancel}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative overflow-hidden ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 bg-sky-300/60"
        style={{ width: `${progress * 100}%` }}
      />
      <span className="relative flex items-center gap-1.5">{children}</span>
    </button>
  );
};
