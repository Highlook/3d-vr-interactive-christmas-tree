import { describe, expect, it } from "vitest";
import * as THREE from "three";
import {
  chooseParticleBudget,
  chooseParticleCount,
  CONFIG,
  PARTICLE_BUDGETS,
} from "../src/config/particleConfig";
import { SnowField } from "../src/three/SnowField";
import { StarField } from "../src/three/StarField";

describe("initial particle budgets", () => {
  it("keeps the full desktop composition for fast multi-core devices", () => {
    expect(chooseParticleBudget({ cores: 8 })).toEqual({
      tier: "high",
      tree: 26000,
      stars: 5200,
      snow: 260,
    });
    // An attached touchscreen with a fine primary pointer is still a laptop.
    expect(
      chooseParticleBudget({ cores: 16, touchPoints: 10, coarsePointer: false }),
    ).toMatchObject({ tier: "high", tree: 26000 });
    expect(chooseParticleCount({ cores: 8 })).toBe(26000);
  });

  it("trades particle density for headroom on medium and constrained CPUs", () => {
    expect(chooseParticleBudget({ cores: 4 })).toEqual(PARTICLE_BUDGETS.balanced);
    expect(chooseParticleBudget({ cores: 2 })).toEqual(PARTICLE_BUDGETS.lite);
    expect(PARTICLE_BUDGETS.high.tree).toBeGreaterThan(PARTICLE_BUDGETS.balanced.tree);
    expect(PARTICLE_BUDGETS.balanced.tree).toBeGreaterThan(PARTICLE_BUDGETS.lite.tree);
    expect(PARTICLE_BUDGETS.high.stars).toBeGreaterThan(PARTICLE_BUDGETS.balanced.stars);
    expect(PARTICLE_BUDGETS.balanced.stars).toBeGreaterThan(PARTICLE_BUDGETS.lite.stars);
    expect(PARTICLE_BUDGETS.high.snow).toBeGreaterThan(PARTICLE_BUDGETS.balanced.snow);
    expect(PARTICLE_BUDGETS.balanced.snow).toBeGreaterThan(PARTICLE_BUDGETS.lite.snow);
    expect(PARTICLE_BUDGETS.lite.stars * 2).toBe(PARTICLE_BUDGETS.high.stars);
    expect(PARTICLE_BUDGETS.lite.snow * 2).toBe(PARTICLE_BUDGETS.high.snow);
  });

  it("uses device memory as a ceiling instead of trusting core count alone", () => {
    expect(chooseParticleBudget({ cores: 16, memoryGb: 4 })).toEqual(PARTICLE_BUDGETS.balanced);
    expect(chooseParticleBudget({ cores: 16, memoryGb: 4.1 }).tier).toBe("high");
    expect(chooseParticleBudget({ cores: 16, memoryGb: 2 })).toEqual(PARTICLE_BUDGETS.lite);
    expect(chooseParticleBudget({ cores: 4, memoryGb: 2 })).toEqual(PARTICLE_BUDGETS.lite);
    expect(chooseParticleBudget({ cores: 4, memoryGb: 0, touchPoints: 5 }).tier).toBe("balanced");
  });

  it("caps high-core touch-first devices and data-saver sessions at balanced", () => {
    expect(chooseParticleBudget({ cores: 8, coarsePointer: true, touchPoints: 5 })).toEqual(
      PARTICLE_BUDGETS.balanced,
    );
    expect(chooseParticleBudget({ cores: 8, coarsePointer: true, touchPoints: 5, saveData: false }).tier).toBe(
      "balanced",
    );
    // A coarse flag without actual touch input is not a phone.
    expect(chooseParticleBudget({ cores: 8, coarsePointer: true, touchPoints: 0 }).tier).toBe("high");
    expect(chooseParticleBudget({ cores: 8, saveData: true }).tier).toBe("balanced");
    // Data saver never upgrades a lite device or downgrades balanced again.
    expect(chooseParticleBudget({ cores: 2, saveData: true }).tier).toBe("lite");
    expect(chooseParticleBudget({ cores: 4, saveData: true }).tier).toBe("balanced");
  });

  it("handles missing or invalid hints conservatively and returns isolated records", () => {
    for (const cores of [undefined, 0, -4, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(chooseParticleBudget({ cores }).tier).toBe("balanced");
    }
    expect(chooseParticleBudget({ cores: 16, memoryGb: Number.NaN }).tier).toBe("high");
    expect(chooseParticleBudget({ cores: 16, memoryGb: -1 }).tier).toBe("high");
    const copy = chooseParticleBudget({ cores: 16 });
    copy.tree = 1;
    expect(PARTICLE_BUDGETS.high.tree).toBe(26000);
    expect(chooseParticleBudget({ cores: 16 }).tree).toBe(26000);
  });
});

describe("point-layer density and render scale", () => {
  it("keeps only a bounded fraction of physical-DPR point pixels", () => {
    expect(CONFIG.maxPointDpr).toBe(1.25);
    expect(CONFIG.maxPointDpr).toBeLessThan(CONFIG.maxDpr);
  });

  it("builds secondary layers at the requested counts and accepts the capped DPR", () => {
    const stars = new StarField(7);
    const snow = new SnowField(13);
    expect(stars.count).toBe(7);
    expect(snow.count).toBe(13);
    expect(snow.geometry.getAttribute("position").count).toBe(13);
    expect(snow.geometry.getAttribute("aSeed").count).toBe(13);
    const starMaterial = (stars.children[0] as THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>).material;
    stars.resize(1.25);
    stars.update(2, 1 / 60);
    expect(starMaterial.uniforms.uPixelRatio.value).toBe(1.25);
    expect(starMaterial.uniforms.uTime.value).toBe(2);
    snow.resize(1.25);
    snow.update(2);
    expect(snow.material.uniforms.uPixelRatio.value).toBe(1.25);
    expect(snow.material.uniforms.uTime.value).toBe(2);
    stars.dispose();
    snow.dispose();
  });

  it("preserves original defaults for standalone layers", () => {
    const stars = new StarField();
    const snow = new SnowField();
    expect(stars.count).toBe(3000);
    expect(snow.count).toBe(260);
    stars.dispose();
    snow.dispose();
  });
});