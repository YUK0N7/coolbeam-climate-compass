// Heat Exposure Index (HEI) engine. Pure maths only: no UI, no I/O, no AI.
// HEI is a dimensionless 0–100 index. It is never a thermometer reading.

export interface HeatInputs {
  /** B: built-up density (%) */
  builtUp: number;
  /** I: impervious surface coverage (%) */
  impervious: number;
  /** V: tree canopy coverage (%) */
  canopy: number;
  /** R: cool-roof coverage (%) */
  coolRoof: number;
}

export interface HeatScenario {
  /** Tree canopy increase in percentage points (0–50). */
  canopyIncrease: number;
  /** Cool-roof coverage increase in percentage points (0–100). */
  coolRoofIncrease: number;
}

export const HEI_WEIGHTS = {
  builtUp: 0.35,
  impervious: 0.3,
  canopyDeficit: 0.2,
  coolRoofDeficit: 0.15,
} as const;

export const SCENARIO_LIMITS = { canopyIncrease: 50, coolRoofIncrease: 100 } as const;
export const HOTSPOT_THRESHOLD = 65;
export const MODERATE_THRESHOLD = 35;

export type RiskBand = "lower" | "moderate" | "higher";

export const RISK_BAND_LABEL: Record<RiskBand, string> = {
  lower: "Lower Risk",
  moderate: "Moderate Risk",
  higher: "Higher Risk",
};

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

const pct = (value: number) => clamp(value, 0, 100);

export interface HeiContributions {
  builtUp: number;
  impervious: number;
  canopyDeficit: number;
  coolRoofDeficit: number;
}

/** The four weighted terms of the HEI formula; they sum to the HEI. */
export function heiContributions(inputs: HeatInputs): HeiContributions {
  return {
    builtUp: HEI_WEIGHTS.builtUp * pct(inputs.builtUp),
    impervious: HEI_WEIGHTS.impervious * pct(inputs.impervious),
    canopyDeficit: HEI_WEIGHTS.canopyDeficit * (100 - pct(inputs.canopy)),
    coolRoofDeficit: HEI_WEIGHTS.coolRoofDeficit * (100 - pct(inputs.coolRoof)),
  };
}

/** HEI = 0.35*B + 0.30*I + 0.20*(100 - V) + 0.15*(100 - R) */
export function computeHei(inputs: HeatInputs): number {
  const c = heiContributions(inputs);
  return c.builtUp + c.impervious + c.canopyDeficit + c.coolRoofDeficit;
}

/** Lower Risk < 35, Moderate Risk 35 to < 65, Higher Risk ≥ 65. */
export function riskBand(hei: number): RiskBand {
  if (hei >= HOTSPOT_THRESHOLD) return "higher";
  if (hei >= MODERATE_THRESHOLD) return "moderate";
  return "lower";
}

export function clampScenario(scenario: HeatScenario): HeatScenario {
  return {
    canopyIncrease: clamp(scenario.canopyIncrease, 0, SCENARIO_LIMITS.canopyIncrease),
    coolRoofIncrease: clamp(scenario.coolRoofIncrease, 0, SCENARIO_LIMITS.coolRoofIncrease),
  };
}

/** Returns a new object; the baseline inputs are never mutated. Percentages cap at 100. */
export function applyScenario(baseline: HeatInputs, scenario: HeatScenario): HeatInputs {
  const s = clampScenario(scenario);
  return {
    builtUp: pct(baseline.builtUp),
    impervious: pct(baseline.impervious),
    canopy: Math.min(100, pct(baseline.canopy) + s.canopyIncrease),
    coolRoof: Math.min(100, pct(baseline.coolRoof) + s.coolRoofIncrease),
  };
}

export interface HeiComparison {
  baseline: number;
  proposed: number;
  /** proposed − baseline (negative means lower exposure). */
  delta: number;
  baselineBand: RiskBand;
  proposedBand: RiskBand;
  proposedInputs: HeatInputs;
}

export function compareHei(baseline: HeatInputs, scenario: HeatScenario): HeiComparison {
  const proposedInputs = applyScenario(baseline, scenario);
  const base = computeHei(baseline);
  const proposed = computeHei(proposedInputs);
  return {
    baseline: base,
    proposed,
    delta: proposed - base,
    baselineBand: riskBand(base),
    proposedBand: riskBand(proposed),
    proposedInputs,
  };
}
