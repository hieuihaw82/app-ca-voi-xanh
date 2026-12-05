/**
 * Cross-device Haptic Feedback Engine (Web Vibration API + safe desktop fallback).
 * Provides nuanced tactile patterns synced to UI buttons, slider ticks, buoy throw,
 * water splashdown, towing pulses, and safety star celebrations.
 */
class HapticFeedbackEngine {
  private enabled = true;
  private lastSliderTickMs = 0;
  private sawUserGesture = false;

  constructor() {
    // Trình duyệt chặn (và báo lỗi) navigator.vibrate trước lần chạm đầu tiên của
    // người dùng, nên chỉ rung sau khi đã có tương tác.
    if (typeof window !== 'undefined') {
      const mark = () => {
        this.sawUserGesture = true;
        window.removeEventListener('pointerdown', mark, true);
        window.removeEventListener('keydown', mark, true);
      };
      window.addEventListener('pointerdown', mark, { capture: true, passive: true });
      window.addEventListener('keydown', mark, { capture: true, passive: true });
    }
  }

  private hasUserGesture(): boolean {
    if (this.sawUserGesture) return true;
    const activation = (navigator as Navigator & {
      userActivation?: { hasBeenActive: boolean };
    }).userActivation;
    return activation?.hasBeenActive ?? false;
  }

  public isSupported(): boolean {
    return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (enabled) {
      this.tap();
    } else if (this.isSupported() && this.hasUserGesture()) {
      try {
        navigator.vibrate(0);
      } catch {
        // Ignore browser vibration restrictions
      }
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private pulse(pattern: number | number[]): void {
    if (!this.enabled || !this.isSupported() || !this.hasUserGesture()) return;
    try {
      navigator.vibrate(pattern);
    } catch {
      // Gracefully ignore when browser blocks vibration outside direct user gesture
    }
  }

  /** Crisp single light tap for standard buttons & hotspot markers */
  public tap(): void {
    this.pulse(14);
  }

  /** Playful double tap when switching survival skill modes */
  public modeSwitch(): void {
    this.pulse([16, 36, 24]);
  }

  /** Gentle dive wave haptic when changing camera preset (especially underwater) */
  public cameraShift(underwater: boolean): void {
    this.pulse(underwater ? [22, 28, 16] : 14);
  }

  /** Micro-tick throttled for smooth range sliders */
  public sliderTick(): void {
    const now = performance.now();
    if (now - this.lastSliderTickMs < 65) return;
    this.lastSliderTickMs = now;
    this.pulse(7);
  }

  /** Rising momentum burst when throwing the life buoy */
  public buoyThrow(): void {
    this.pulse([18, 22, 34]);
  }

  /** Water impact thud + concentric ripple decay when the buoy hits the pool */
  public splashdown(): void {
    this.pulse([48, 30, 22, 26, 12]);
  }

  /** Gentle rhythmic tug while towing the swimmer to the pool edge */
  public ropePullTick(): void {
    this.pulse(10);
  }

  /** Joyful celebratory pattern when completing rescue or earning a star */
  public celebrate(): void {
    this.pulse([28, 42, 28, 42, 72]);
  }

  /** Sparkly reward double-pulse for discovering a new safety checkpoint */
  public starEarned(): void {
    this.pulse([18, 34, 42]);
  }

  /** Soft double-buzz when tapping an incorrect hotspot during Quick Challenge */
  public wrongTap(): void {
    this.pulse([34, 28, 34]);
  }

  /** Subtle crisp tick during final 3 seconds of Quick Challenge timer */
  public countdownTick(): void {
    this.pulse(9);
  }
}

export const haptics = new HapticFeedbackEngine();
