/** Tunables for the frame-time driven pixel-ratio governor. */
export interface AdaptiveQualityOptions {
  /** Lowest renderer pixel ratio; CSS layout and scene stay untouched. */
  minPixelRatio: number;
  /** One low-FPS window lowers the ratio by this much. */
  decreaseStep: number;
  /** Recovery is deliberately finer than the drop for hysteresis. */
  increaseStep: number;
  /** Window duration in seconds; one window is not enough to downgrade. */
  sampleSeconds: number;
  /** Consecutive low-FPS windows required before downgrading. */
  lowWindows: number;
  /** Warm-up after creation or returning to a visible tab. */
  warmupSeconds: number;
  /** An average below this is considered low. */
  lowFps: number;
  /** Only frames above this rate count towards recovery. */
  recoveryFps: number;
  /** Continuous healthy time required before a recovery step. */
  recoverySeconds: number;
  /** Longer frame gaps are stalls/tab switches, not GPU performance. */
  maxFrameSeconds: number;
}

export const DEFAULT_ADAPTIVE_QUALITY: AdaptiveQualityOptions = {
  minPixelRatio: 0.85,
  decreaseStep: 0.25,
  increaseStep: 0.15,
  sampleSeconds: 3,
  lowWindows: 2,
  warmupSeconds: 2,
  lowFps: 43,
  recoveryFps: 57,
  recoverySeconds: 10,
  maxFrameSeconds: 0.25,
};

export interface QualityWindow {
  /** Frames per second measured over this window, excluding pauses. */
  fps: number;
  /** Pixel ratio in effect after this window's decision. */
  pixelRatio: number;
  changed: boolean;
  reason: "stable" | "low" | "downgrade" | "upgrade";
}

/**
 * Keeps rendering resolution adaptive without changing CSS size or camera framing.
 *
 * - The first warm-upSeconds are never judged.
 * - A window is at least sampleSeconds of actual rendered frames.
 * - lowWindows consecutive windows below lowFps lower pixelRatio by decreaseStep.
 * - recoverySeconds of strictly high-FPS windows (above recoveryFps) are
 *   required before increasing by the smaller increaseStep.
 * - A long task/tab switch is discarded together with the partial window so it
 *   can neither fake a high FPS nor trigger a downgrade.
 */
export class AdaptiveQuality {
  readonly options: AdaptiveQualityOptions;
  readonly targetPixelRatio: number;
  private current: number;
  private warmupRemaining: number;
  private windowFrames = 0;
  private windowSeconds = 0;
  private consecutiveLow = 0;
  private healthySeconds = 0;

  constructor(
    targetPixelRatio: number,
    options: Partial<AdaptiveQualityOptions> = {},
    currentPixelRatio = targetPixelRatio,
  ) {
    const requested = { ...DEFAULT_ADAPTIVE_QUALITY, ...options };
    const { minPixelRatio, sampleSeconds, warmupSeconds, lowWindows, recoverySeconds } = requested;
    if (!(minPixelRatio > 0) || !Number.isFinite(minPixelRatio)) {
      throw new RangeError("minPixelRatio must be a positive number");
    }
    if (!(sampleSeconds > 0) || !(warmupSeconds >= 0) || !(recoverySeconds > 0)) {
      throw new RangeError("sampling durations must be positive");
    }
    if (!Number.isFinite(lowWindows) || lowWindows < 1) {
      throw new RangeError("lowWindows must be at least 1");
    }
    const finiteTarget = Number.isFinite(targetPixelRatio) && targetPixelRatio > 0
      ? targetPixelRatio
      : 1;
    this.targetPixelRatio = finiteTarget;
    // At browser zoom < 100% a 0.5 DPR target must not be raised to the 0.85 floor.
    this.options = { ...requested, minPixelRatio: Math.min(minPixelRatio, finiteTarget) };
    const floor = this.options.minPixelRatio;
    this.current = Math.min(finiteTarget, Math.max(floor, Number.isFinite(currentPixelRatio) ? currentPixelRatio : finiteTarget));
    this.warmupRemaining = warmupSeconds;
  }

  get pixelRatio(): number {
    return this.current;
  }

  get warmingUp(): boolean {
    return this.warmupRemaining > 0;
  }

  /** Forget partial measurements after the tab was hidden or resumed. */
  resetForResume(): void {
    this.warmupRemaining = this.options.warmupSeconds;
    this.clearWindow();
    this.consecutiveLow = 0;
    this.healthySeconds = 0;
  }

  private clearWindow(): void {
    this.windowFrames = 0;
    this.windowSeconds = 0;
  }

  /**
   * Feed one requestAnimationFrame interval (in seconds). Returns null until
   * a complete measurement window exists, or when the interval is invalid /
   * a long stall. The caller only acts on a returned QualityWindow.
   */
  sample(frameSeconds: number): QualityWindow | null {
    if (!Number.isFinite(frameSeconds) || frameSeconds <= 0) return null;
    if (frameSeconds > this.options.maxFrameSeconds) {
      // A 1.5 s layout task or debugger pause says nothing about steady GPU cost.
      this.clearWindow();
      this.healthySeconds = 0;
      return null;
    }
    if (this.warmupRemaining > 0) {
      const remaining = this.warmupRemaining - frameSeconds;
      // Snap accumulated rounding noise (e.g. 120 × 1/60 s) to an exact end.
      this.warmupRemaining = remaining < 1e-9 ? 0 : remaining;
      return null;
    }
    this.windowFrames++;
    this.windowSeconds += frameSeconds;
    // requestAnimationFrame intervals are fractional; tolerate accumulated rounding noise.
    if (this.windowSeconds + 1e-9 < this.options.sampleSeconds) return null;

    const fps = this.windowFrames / this.windowSeconds;
    const measuredSeconds = this.windowSeconds;
    this.clearWindow();
    const { minPixelRatio, lowFps, recoveryFps, lowWindows, decreaseStep, increaseStep, recoverySeconds } = this.options;
    let reason: QualityWindow["reason"] = "stable";
    let changed = false;

    if (fps < lowFps) {
      this.healthySeconds = 0;
      this.consecutiveLow++;
      reason = "low";
      if (this.consecutiveLow >= lowWindows && this.current > minPixelRatio) {
        this.current = Math.round(Math.max(minPixelRatio, this.current - decreaseStep) * 1e6) / 1e6;
        this.consecutiveLow = 0;
        changed = true;
        reason = "downgrade";
      }
    } else {
      this.consecutiveLow = 0;
      if (fps > recoveryFps && this.current < this.targetPixelRatio) {
        this.healthySeconds += measuredSeconds;
        if (this.healthySeconds >= recoverySeconds) {
          this.current = Math.round(Math.min(this.targetPixelRatio, this.current + increaseStep) * 1e6) / 1e6;
          this.healthySeconds = 0;
          changed = true;
          reason = "upgrade";
        }
      } else {
        this.healthySeconds = 0;
      }
    }
    return { fps, pixelRatio: this.current, changed, reason };
  }
}
