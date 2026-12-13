import { BASELINE_FACTORS } from "./carbon-engine";
import { DISCLAIMER } from "./cells";
import { RISK_BAND_LABEL } from "./engine";
import type { CellSummary } from "./summary";

const r = (value: number, digits = 2) => Number(value.toFixed(digits));

export function buildScenarioExport(s: CellSummary) {
  return {
    disclaimer: DISCLAIMER,
    cell: { id: s.cell.id, name: s.cell.name },
    baseline: {
      builtUpDensityPct: s.cell.heat.builtUp,
      imperviousCoveragePct: s.cell.heat.impervious,
      treeCanopyPct: s.cell.heat.canopy,
      coolRoofPct: s.cell.heat.coolRoof,
      heatExposureIndex: r(s.hei.baseline),
      riskBand: RISK_BAND_LABEL[s.hei.baselineBand],
      concreteVolumeM3: s.takeoff.concreteM3,
      steelMassKg: s.takeoff.steelKg,
      concreteFactorKgCO2ePerM3: BASELINE_FACTORS.concrete,
      steelFactorKgCO2ePerKg: BASELINE_FACTORS.steel,
      embodiedCarbonKgCO2e: r(s.carbon.baselineKg, 0),
    },
    scenarioSettings: {
      treeCanopyIncreasePctPoints: s.scenario.canopyIncrease,
      coolRoofIncreasePctPoints: s.scenario.coolRoofIncrease,
      concreteSpecification: s.concreteOption.name,
      concreteFactorKgCO2ePerM3: s.concreteOption.factor,
      steelSpecification: s.steelOption.name,
      steelFactorKgCO2ePerKg: s.steelOption.factor,
    },
    results: {
      proposedTreeCanopyPct: s.hei.proposedInputs.canopy,
      proposedCoolRoofPct: s.hei.proposedInputs.coolRoof,
      proposedHeatExposureIndex: r(s.hei.proposed),
      proposedRiskBand: RISK_BAND_LABEL[s.hei.proposedBand],
      heatExposureIndexDelta: r(s.hei.delta),
      proposedEmbodiedCarbonKgCO2e: r(s.carbon.alternativeKg, 0),
      embodiedCarbonDeltaKgCO2e: r(s.carbon.deltaKg, 0),
      embodiedCarbonChangePct: s.carbon.percentChange === null ? null : r(s.carbon.percentChange),
    },
    notes: [
      "HEI is a dimensionless 0–100 index, not a physical measurement.",
      "Embodied carbon covers cradle-to-gate stages A1–A3 only, from concrete volume and steel mass.",
      "Canopy and cool-roof interventions do not change structural material quantities.",
      "Proposed scenarios are modelled comparisons, not achieved environmental reductions.",
    ],
  };
}

export function scenarioExportText(s: CellSummary): string {
  const e = buildScenarioExport(s);
  return [
    `CoolBeam AI scenario summary — ${e.cell.id} ${e.cell.name}`,
    e.disclaimer,
    "",
    "BASELINE",
    `  Built-up density: ${e.baseline.builtUpDensityPct}%`,
    `  Impervious coverage: ${e.baseline.imperviousCoveragePct}%`,
    `  Tree canopy: ${e.baseline.treeCanopyPct}%`,
    `  Cool-roof coverage: ${e.baseline.coolRoofPct}%`,
    `  Heat Exposure Index: ${e.baseline.heatExposureIndex} (${e.baseline.riskBand})`,
    `  Concrete volume: ${e.baseline.concreteVolumeM3} m3`,
    `  Steel mass: ${e.baseline.steelMassKg} kg`,
    `  Embodied carbon (A1-A3): ${e.baseline.embodiedCarbonKgCO2e} kg CO2e`,
    "",
    "SCENARIO SETTINGS",
    `  Tree canopy increase: +${e.scenarioSettings.treeCanopyIncreasePctPoints} percentage points`,
    `  Cool-roof increase: +${e.scenarioSettings.coolRoofIncreasePctPoints} percentage points`,
    `  Concrete: ${e.scenarioSettings.concreteSpecification} (${e.scenarioSettings.concreteFactorKgCO2ePerM3} kg CO2e/m3)`,
    `  Steel: ${e.scenarioSettings.steelSpecification} (${e.scenarioSettings.steelFactorKgCO2ePerKg} kg CO2e/kg)`,
    "",
    "RESULTS",
    `  Proposed Heat Exposure Index: ${e.results.proposedHeatExposureIndex} (${e.results.proposedRiskBand})`,
    `  HEI change: ${e.results.heatExposureIndexDelta} index points`,
    `  Proposed embodied carbon: ${e.results.proposedEmbodiedCarbonKgCO2e} kg CO2e`,
    `  Embodied carbon change: ${e.results.embodiedCarbonDeltaKgCO2e} kg CO2e` +
      (e.results.embodiedCarbonChangePct === null ? "" : ` (${e.results.embodiedCarbonChangePct}%)`),
    "",
    "NOTES",
    ...e.notes.map((n) => `  - ${n}`),
  ].join("\n");
}
