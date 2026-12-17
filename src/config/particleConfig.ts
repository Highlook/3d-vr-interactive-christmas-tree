export const PALETTE = [
  "#d5a569",
  "#f5d6a0",
  "#fff3da",
  "#b97537",
  "#fff7e8",
] as const;

export type QualityTier = "high" | "balanced" | "lite";
export interface DeviceHints {
  cores?: number;
  /** Approximate device memory in GiB, when the browser exposes it. */
  memoryGb?: number;
  coarsePointer?: boolean;
  touchPoints?: number;
  saveData?: boolean;
}
export interface ParticleBudget {
  tier: QualityTier;
  tree: number;
  stars: number;
  snow: number;
}
/** Desktop default retains the original 51,020-particle composition. */
export const PARTICLE_BUDGETS: Readonly<Record<QualityTier, Readonly<ParticleBudget>>> = {
  high: { tier: "high", tree: 26000, stars: 5200, snow: 260 },
  balanced: { tier: "balanced", tree: 20000, stars: 3900, snow: 195 },
  lite: { tier: "lite", tree: 15000, stars: 2600, snow: 130 },
};

function readDeviceHints(): DeviceHints {
  if (typeof navigator === "undefined") return {};
  const connection = (navigator as Navigator & {
    connection?: { saveData?: boolean };
  }).connection;
  return {
    cores: navigator.hardwareConcurrency || undefined,
    memoryGb: (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
    coarsePointer:
      typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia("(pointer: coarse)").matches
        : false,
    touchPoints: navigator.maxTouchPoints || 0,
    saveData: connection?.saveData === true,
  };
}

/**
 * Pick the initial particle composition from coarse runtime hints only. No
 * persistent fingerprint or user-agent string is stored. The tree is reduced
 * first; secondary stars/snow follow so every tier keeps the same silhouette.
 */
export function chooseParticleBudget(
  hints: DeviceHints = readDeviceHints(),
): ParticleBudget {
  const cores =
    typeof hints.cores === "number" && Number.isFinite(hints.cores) && hints.cores > 0
      ? hints.cores
      : 4;
  let tier: QualityTier = cores >= 8 ? "high" : cores >= 4 ? "balanced" : "lite";
  const memory =
    typeof hints.memoryGb === "number" && Number.isFinite(hints.memoryGb)
      ? hints.memoryGb
      : undefined;
  if (memory !== undefined && memory > 0) {
    if (memory <= 2) tier = "lite";
    else if (memory <= 4 && tier === "high") tier = "balanced";
  }
  // High core counts on phones/tablets do not describe sustained GPU fill
  // rate. Primary touch (rather than a touchscreen laptop) drops one tier.
  const touchFirst = hints.coarsePointer === true && (hints.touchPoints ?? 0) > 0;
  if (touchFirst && tier === "high") tier = "balanced";
  if (hints.saveData === true && tier === "high") tier = "balanced";
  return { ...PARTICLE_BUDGETS[tier] };
}

export function chooseParticleCount(hints?: DeviceHints) {
  return chooseParticleBudget(hints).tree;
}
export const CONFIG = {
  textParticleSpacing: 4,
  textParticleDensity: 0.34,
  textParticleSize: 3.6,
  textGlowIntensity: 2.0,
  textBloomStrength: 0.72,
  duration: 1.7,
  minParticles: 15000,
  maxParticles: 26000,
  maxDpr: 1.7,
  // CSS/apparent point size stays close to 1x while the scene can still
  // sharpen to maxDpr. Limiting sprite fill costs less than shrinking canvas.
  maxPointDpr: 1.25,
  treeBottom: -3.8,
  treeHeight: 8.4,
  treeRadius: 2.75,
};