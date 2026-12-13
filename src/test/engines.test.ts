import { describe, expect, it } from "vitest";

import { BASELINE_FACTORS, compareCarbon, computeCarbon } from "@/lib/carbon-engine";
import { CELLS } from "@/lib/cells";
import { applyScenario, compareHei, computeHei, riskBand } from "@/lib/engine";

describe("Heat Exposure Index", () => {
  it("HEI = 0.35*B + 0.30*I + 0.20*(100 - V) + 0.15*(100 - R)", () => {
    expect(computeHei({ builtUp: 80, impervious: 70, canopy: 10, coolRoof: 20 })).toBeCloseTo(
      0.35 * 80 + 0.3 * 70 + 0.2 * 90 + 0.15 * 80,
    );
    expect(computeHei({ builtUp: 100, impervious: 100, canopy: 0, coolRoof: 0 })).toBeCloseTo(100);
    expect(computeHei({ builtUp: 0, impervious: 0, canopy: 100, coolRoof: 100 })).toBeCloseTo(0);
  });

  it("bands: lower < 35, moderate 35 to < 65, higher >= 65", () => {
    expect(riskBand(34.99)).toBe("lower");
    expect(riskBand(35)).toBe("moderate");
    expect(riskBand(64.99)).toBe("moderate");
    expect(riskBand(65)).toBe("higher");
  });

  it("limits canopy increase to 50 and cool-roof increase to 100 percentage points", () => {
    const base = { builtUp: 50, impervious: 50, canopy: 10, coolRoof: 0 };
    const out = applyScenario(base, { canopyIncrease: 80, coolRoofIncrease: 250 });
    expect(out.canopy).toBe(60);
    expect(out.coolRoof).toBe(100);
  });

  it("caps adjusted percentages at 100%", () => {
    const out = applyScenario(
      { builtUp: 50, impervious: 50, canopy: 85, coolRoof: 60 },
      { canopyIncrease: 50, coolRoofIncrease: 100 },
    );
    expect(out.canopy).toBe(100);
    expect(out.coolRoof).toBe(100);
  });

  it("never mutates the baseline cell data", () => {
    const cell = CELLS[0]!;
    const before = JSON.stringify(cell);
    const result = compareHei(cell.heat, { canopyIncrease: 50, coolRoofIncrease: 100 });
    expect(JSON.stringify(cell)).toBe(before);
    expect(Object.isFrozen(cell.heat)).toBe(true);
    expect(result.proposed).toBeLessThan(result.baseline);
    expect(result.delta).toBeCloseTo(result.proposed - result.baseline);
  });
});

describe("Embodied carbon (A1–A3)", () => {
  it("carbon = concrete m³ × factor + steel kg × factor, baseline 320 and 1.9", () => {
    expect(BASELINE_FACTORS).toEqual({ concrete: 320, steel: 1.9 });
    expect(computeCarbon({ concreteM3: 100, steelKg: 1000 }, BASELINE_FACTORS)).toBeCloseTo(33900);
  });

  it("delta = alternative − baseline and percentage = delta / baseline × 100", () => {
    const result = compareCarbon({ concreteM3: 100, steelKg: 1000 }, { concrete: 175, steel: 1.1 });
    expect(result.baselineKg).toBeCloseTo(33900);
    expect(result.alternativeKg).toBeCloseTo(18600);
    expect(result.deltaKg).toBeCloseTo(-15300);
    expect(result.percentChange).toBeCloseTo((-15300 / 33900) * 100);
  });

  it("gives no percentage when the baseline is zero", () => {
    expect(compareCarbon({ concreteM3: 0, steelKg: 0 }, { concrete: 175, steel: 1.1 }).percentChange).toBeNull();
  });
});
