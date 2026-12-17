import { describe, expect, it } from "vitest";
import { AdaptiveQuality, type QualityWindow } from "../src/three/AdaptiveQuality";

/** Feed rounded frame count at a steady cadence; returns the last emitted window. */
function run(governor: AdaptiveQuality, seconds: number, fps: number): QualityWindow | null {
  let last: QualityWindow | null = null;
  for (let i = 0; i < Math.round(seconds * fps); i++) {
    const result = governor.sample(1 / fps);
    if (result) last = result;
  }
  return last;
}
function warmed(target = 1.7, fps = 60) {
  const governor = new AdaptiveQuality(target);
  expect(run(governor, 2, fps)).toBeNull();
  return governor;
}

describe("adaptive pixel ratio governor", () => {
  it("keeps the target DPR when the first window is healthy", () => {
    const governor = warmed();
    expect(governor.pixelRatio).toBe(1.7);
    const window = run(governor, 3, 60);
    expect(window).toMatchObject({ reason: "stable", changed: false, pixelRatio: 1.7 });
    expect(window!.fps).toBeCloseTo(60, 1);
  });

  it("never judges or measures frames during warm-up", () => {
    const governor = new AdaptiveQuality(1.7);
    expect(run(governor, 1.99, 100)).toBeNull();
    expect(governor.warmingUp).toBe(true);
    expect(governor.sample(0.02)).toBeNull();
    expect(governor.pixelRatio).toBe(1.7);
    expect(governor.sample(1 / 60)).toBeNull(); // warm-up just ended; no window yet
    expect(governor.warmingUp).toBe(false);
  });

  it("needs consecutive low windows and steps down to the 0.85 floor", () => {
    const governor = warmed();
    expect(run(governor, 3, 30)).toMatchObject({ reason: "low", changed: false, pixelRatio: 1.7 });
    expect(run(governor, 3, 30)).toMatchObject({ reason: "downgrade", changed: true, pixelRatio: 1.45 });
    expect(run(governor, 3, 30)).toMatchObject({ reason: "low", pixelRatio: 1.45 });
    expect(run(governor, 3, 30)).toMatchObject({ reason: "downgrade", pixelRatio: 1.2 });
    run(governor, 6, 30);
    expect(governor.pixelRatio).toBeCloseTo(0.95, 5);
    run(governor, 6, 30);
    expect(governor.pixelRatio).toBeCloseTo(0.85, 5);
    expect(run(governor, 6, 30)).toMatchObject({ changed: false, reason: "low", pixelRatio: 0.85 });
  });

  it("a single low window is not enough and a healthy window clears it", () => {
    const governor = warmed();
    expect(run(governor, 3, 35)).toMatchObject({ reason: "low", pixelRatio: 1.7 });
    expect(run(governor, 3, 50)).toMatchObject({ reason: "stable", pixelRatio: 1.7 });
    expect(run(governor, 3, 35)).toMatchObject({ reason: "low", pixelRatio: 1.7 });
    expect(run(governor, 3, 50)).toMatchObject({ reason: "stable", pixelRatio: 1.7 });
  });

  it("discards a 1.5-second main-thread stall without downgrading or inflating FPS", () => {
    const governor = warmed();
    expect(run(governor, 1, 30)).toBeNull();
    expect(governor.sample(1.5)).toBeNull();
    expect(governor.pixelRatio).toBe(1.7);
    expect(run(governor, 2.9, 60)).toBeNull(); // partial pre-stall work was discarded
    const window = run(governor, 3, 60);
    expect(window).toMatchObject({ reason: "stable", changed: false, pixelRatio: 1.7 });
    expect(window!.fps).toBeCloseTo(60, 1);
  });

  it("ignores invalid intervals and bounds outlier frame deltas", () => {
    const governor = new AdaptiveQuality(1.7);
    for (const invalid of [Number.NaN, Number.POSITIVE_INFINITY, 0, -1]) {
      expect(governor.sample(invalid)).toBeNull();
    }
    expect(governor.sample(0.3)).toBeNull();
    expect(governor.pixelRatio).toBe(1.7);
  });

  it("recovers only after 10 seconds above 57 FPS and uses a smaller upward step", () => {
    const governor = warmed();
    run(governor, 6, 30);
    expect(governor.pixelRatio).toBe(1.45);
    expect(run(governor, 12, 57)).toMatchObject({ changed: false, pixelRatio: 1.45 });
    for (let i = 0; i < 3; i++) {
      expect(run(governor, 3, 60)).toMatchObject({ changed: false, pixelRatio: 1.45 });
    }
    expect(governor.pixelRatio).toBe(1.45);
    expect(run(governor, 3, 60)).toMatchObject({ reason: "upgrade", changed: true, pixelRatio: 1.6 });
    expect(governor.pixelRatio).toBeCloseTo(1.6, 5);
    expect(governor.pixelRatio).toBeLessThanOrEqual(governor.targetPixelRatio);
    expect(run(governor, 3, 60)).toMatchObject({ changed: false, pixelRatio: 1.6 });
  });

  it("a mediocre or low window breaks an otherwise healthy recovery streak", () => {
    const governor = warmed();
    run(governor, 6, 30);
    expect(governor.pixelRatio).toBe(1.45);
    run(governor, 9, 60);
    expect(run(governor, 3, 50)).toMatchObject({ changed: false, pixelRatio: 1.45 });
    for (let i = 0; i < 3; i++) expect(run(governor, 3, 60)?.changed).toBe(false);
    expect(run(governor, 3, 60)).toMatchObject({ reason: "upgrade", pixelRatio: 1.6 });
  });

  it("never exceeds the device target on recovery", () => {
    const governor = new AdaptiveQuality(1.1);
    run(governor, 8, 30);
    expect(governor.pixelRatio).toBeCloseTo(0.85, 5);
    expect(run(governor, 12, 60)).toMatchObject({ reason: "upgrade", pixelRatio: 1.0 });
    expect(run(governor, 12, 60)).toMatchObject({ pixelRatio: 1.1 });
    expect(run(governor, 12, 60)).toMatchObject({ changed: false, pixelRatio: 1.1 });
  });

  it("restarts warm-up and clears counters when returning from a hidden tab", () => {
    const governor = warmed();
    run(governor, 3, 30); // one low window remembered
    governor.resetForResume();
    expect(governor.warmingUp).toBe(true);
    expect(run(governor, 2, 30)).toBeNull();
    expect(run(governor, 3, 30)).toMatchObject({ changed: false, pixelRatio: 1.7 });
    expect(run(governor, 3, 30)).toMatchObject({ changed: true, pixelRatio: 1.45 });
  });

  it("preserves sub-100% browser zoom targets below the usual floor", () => {
    const governor = new AdaptiveQuality(0.5);
    expect(governor.pixelRatio).toBe(0.5);
    expect(governor.options.minPixelRatio).toBe(0.5);
    run(governor, 8, 30);
    expect(governor.pixelRatio).toBe(0.5);
  });

  it("rejects nonsensical policy values", () => {
    expect(() => new AdaptiveQuality(1.7, { minPixelRatio: 0 })).toThrow(RangeError);
    expect(() => new AdaptiveQuality(1.7, { sampleSeconds: 0 })).toThrow(RangeError);
    expect(() => new AdaptiveQuality(1.7, { lowWindows: 0 })).toThrow(RangeError);
  });
});
