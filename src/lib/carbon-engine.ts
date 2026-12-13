// Embodied carbon engine (cradle-to-gate, lifecycle stages A1–A3). Pure maths only.
// Carbon is derived strictly from physical quantities: concrete volume (m³) and steel mass (kg).

export interface MaterialQuantities {
  concreteM3: number;
  steelKg: number;
}

export interface MaterialFactors {
  /** kg CO2e per m³ of concrete */
  concrete: number;
  /** kg CO2e per kg of steel */
  steel: number;
}

export interface MaterialOption {
  id: string;
  name: string;
  factor: number;
}

export const BASELINE_FACTORS: MaterialFactors = { concrete: 320, steel: 1.9 };

export const CONCRETE_OPTIONS = [
  { id: "cem1", name: "Standard CEM I", factor: 320 },
  { id: "flyash30", name: "30% Fly Ash blend", factor: 240 },
  { id: "ggbs50", name: "50% GGBS slag blend", factor: 175 },
] as const satisfies readonly MaterialOption[];

export const STEEL_OPTIONS = [
  { id: "bos", name: "Standard basic oxygen steel", factor: 1.9 },
  { id: "eaf70", name: "70% Electric Arc Furnace scrap steel", factor: 1.1 },
] as const satisfies readonly MaterialOption[];

export type ConcreteOptionId = (typeof CONCRETE_OPTIONS)[number]["id"];
export type SteelOptionId = (typeof STEEL_OPTIONS)[number]["id"];

export function getConcreteOption(id: string): MaterialOption {
  return CONCRETE_OPTIONS.find((o) => o.id === id) ?? CONCRETE_OPTIONS[0];
}

export function getSteelOption(id: string): MaterialOption {
  return STEEL_OPTIONS.find((o) => o.id === id) ?? STEEL_OPTIONS[0];
}

const nonNegative = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0);

/** Carbon (kg CO2e) = concrete m³ × concrete factor + steel kg × steel factor */
export function computeCarbon(quantities: MaterialQuantities, factors: MaterialFactors): number {
  return (
    nonNegative(quantities.concreteM3) * factors.concrete +
    nonNegative(quantities.steelKg) * factors.steel
  );
}

export interface CarbonComparison {
  baselineKg: number;
  alternativeKg: number;
  /** alternative − baseline (negative means a lower footprint). */
  deltaKg: number;
  /** (delta / baseline) × 100, or null when the baseline is not above zero. */
  percentChange: number | null;
}

export function compareCarbon(
  quantities: MaterialQuantities,
  alternative: MaterialFactors,
  baseline: MaterialFactors = BASELINE_FACTORS,
): CarbonComparison {
  const baselineKg = computeCarbon(quantities, baseline);
  const alternativeKg = computeCarbon(quantities, alternative);
  const deltaKg = alternativeKg - baselineKg;
  return {
    baselineKg,
    alternativeKg,
    deltaKg,
    percentChange: baselineKg > 0 ? (deltaKg / baselineKg) * 100 : null,
  };
}

export function kgToTonnes(kg: number): number {
  return kg / 1000;
}
