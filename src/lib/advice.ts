// Shared (browser-safe) contract for /api/climate-advice plus the rule-based fallback.
import { z } from "zod";

import { BASELINE_FACTORS } from "./carbon-engine";
import { DISCLAIMER } from "./cells";
import {
  HOTSPOT_THRESHOLD,
  MODERATE_THRESHOLD,
  RISK_BAND_LABEL,
  SCENARIO_LIMITS,
  heiContributions,
  riskBand,
} from "./engine";
import { fmtNum, fmtSigned } from "./format";
import type { CellSummary } from "./summary";

const pctField = z.number().min(0).max(100);

export const adviceRequestSchema = z.object({
  cellId: z.string().trim().min(1).max(16),
  cellName: z.string().trim().min(1).max(80),
  baselineHei: z.number().min(0).max(100),
  proposedHei: z.number().min(0).max(100),
  baselineCarbonKg: z.number().min(0),
  proposedCarbonKg: z.number().min(0),
  canopyIncrease: z.number().min(0).max(50),
  coolRoofIncrease: z.number().min(0).max(100),
  // Optional extra engine outputs so guidance never has to guess an indicator or factor.
  indicators: z
    .object({
      builtUpPct: pctField,
      imperviousPct: pctField,
      baselineCanopyPct: pctField,
      proposedCanopyPct: pctField,
      baselineCoolRoofPct: pctField,
      proposedCoolRoofPct: pctField,
      concreteVolumeM3: z.number().min(0),
      steelMassKg: z.number().min(0),
      concreteSpecification: z.string().trim().min(1).max(80),
      concreteFactorKgPerM3: z.number().min(0),
      steelSpecification: z.string().trim().min(1).max(80),
      steelFactorKgPerKg: z.number().min(0),
    })
    .optional(),
});

export type AdviceRequest = z.infer<typeof adviceRequestSchema>;

const text = z.string().trim().min(1).max(1200);

export const recommendationSchema = z.object({
  issue: text,
  action: text,
  expectedBenefit: text,
  tradeOff: text,
});

/** What the model must return: exactly three prioritised recommendations. */
export const aiAdviceSchema = z.object({
  summary: text,
  keyDrivers: z.array(text).min(1).max(6),
  recommendations: z.array(recommendationSchema).length(3),
  dataLimitations: text,
});

export type AiAdvice = z.infer<typeof aiAdviceSchema>;
export type Recommendation = z.infer<typeof recommendationSchema>;

export interface AdviceResponse extends AiAdvice {
  source: "ai" | "rule-based";
  disclaimer: string;
}

// Anything matching this is discarded: no thermometer units and no money, ever.
const FORBIDDEN = /°|temperature|celsius|fahrenheit|cost|financial|[$€£¥₹]/i;

export function containsForbidden(value: string): boolean {
  return FORBIDDEN.test(value);
}

export function adviceTexts(advice: AiAdvice): string[] {
  return [
    advice.summary,
    advice.dataLimitations,
    ...advice.keyDrivers,
    ...advice.recommendations.flatMap((r) => [r.issue, r.action, r.expectedBenefit, r.tradeOff]),
  ];
}

export function adviceIsClean(advice: AiAdvice): boolean {
  return !adviceTexts(advice).some(containsForbidden);
}

export function buildAdviceRequest(s: CellSummary): AdviceRequest {
  return {
    cellId: s.cell.id,
    cellName: s.cell.name,
    baselineHei: s.hei.baseline,
    proposedHei: s.hei.proposed,
    baselineCarbonKg: s.carbon.baselineKg,
    proposedCarbonKg: s.carbon.alternativeKg,
    canopyIncrease: s.scenario.canopyIncrease,
    coolRoofIncrease: s.scenario.coolRoofIncrease,
    indicators: {
      builtUpPct: s.cell.heat.builtUp,
      imperviousPct: s.cell.heat.impervious,
      baselineCanopyPct: s.cell.heat.canopy,
      proposedCanopyPct: s.hei.proposedInputs.canopy,
      baselineCoolRoofPct: s.cell.heat.coolRoof,
      proposedCoolRoofPct: s.hei.proposedInputs.coolRoof,
      concreteVolumeM3: s.takeoff.concreteM3,
      steelMassKg: s.takeoff.steelKg,
      concreteSpecification: s.concreteOption.name,
      concreteFactorKgPerM3: s.concreteOption.factor,
      steelSpecification: s.steelOption.name,
      steelFactorKgPerKg: s.steelOption.factor,
    },
  };
}

const DATA_LIMITATIONS =
  "All inputs are illustrative demo data, not verified observations, so these results show modelled direction only and are not achieved environmental reductions.";

/**
 * Deterministic guidance built only from the supplied engine outputs.
 * Used when the AI service is unavailable or its answer is rejected.
 */
export function buildRuleBasedAdvice(req: AdviceRequest): AdviceResponse {
  const heiDelta = req.proposedHei - req.baselineHei;
  const carbonDelta = req.proposedCarbonKg - req.baselineCarbonKg;
  const band = riskBand(req.proposedHei);
  const ind = req.indicators;
  const place = `${req.cellId} ${req.cellName}`;

  const summary =
    `${place}: the Heat Exposure Index moves from ${fmtNum(req.baselineHei)} to ` +
    `${fmtNum(req.proposedHei)} (${fmtSigned(heiDelta)} index points), placing the proposed scenario in the ` +
    `${RISK_BAND_LABEL[band]} band. Modelled embodied carbon (A1–A3) moves from ` +
    `${fmtNum(req.baselineCarbonKg, 0)} to ${fmtNum(req.proposedCarbonKg, 0)} kg CO2e ` +
    `(${fmtSigned(carbonDelta, 0)} kg CO2e). These are illustrative modelled values.`;

  let keyDrivers: string[];
  if (ind) {
    const c = heiContributions({
      builtUp: ind.builtUpPct,
      impervious: ind.imperviousPct,
      canopy: ind.proposedCanopyPct,
      coolRoof: ind.proposedCoolRoofPct,
    });
    keyDrivers = [
      { label: `Built-up density at ${fmtNum(ind.builtUpPct, 0)}%`, points: c.builtUp },
      { label: `Impervious surface coverage at ${fmtNum(ind.imperviousPct, 0)}%`, points: c.impervious },
      { label: `Tree canopy at ${fmtNum(ind.proposedCanopyPct, 0)}% in the proposed scenario`, points: c.canopyDeficit },
      { label: `Cool-roof coverage at ${fmtNum(ind.proposedCoolRoofPct, 0)}% in the proposed scenario`, points: c.coolRoofDeficit },
    ]
      .sort((a, b) => b.points - a.points)
      .slice(0, 3)
      .map((d) => `${d.label} contributes ${fmtNum(d.points)} of the ${fmtNum(req.proposedHei)} HEI points.`);
  } else {
    keyDrivers = [
      "Built-up density carries the largest weight in the HEI.",
      "Impervious surface coverage carries the second-largest weight.",
      "Missing tree canopy and missing cool-roof coverage add the remaining exposure.",
    ];
  }

  const canopyRoom = SCENARIO_LIMITS.canopyIncrease - req.canopyIncrease;
  const roofRoom = SCENARIO_LIMITS.coolRoofIncrease - req.coolRoofIncrease;

  const canopyRec: Recommendation =
    canopyRoom > 0
      ? {
          issue:
            `The scenario adds ${fmtNum(req.canopyIncrease, 0)} of a possible ` +
            `${SCENARIO_LIMITS.canopyIncrease} percentage points of tree canopy, and the proposed HEI is ` +
            `${fmtNum(req.proposedHei)} (${RISK_BAND_LABEL[band]}).`,
          action:
            "Test a larger tree canopy increase in Heat Intelligence, prioritising streets and open ground without shade.",
          expectedBenefit: "Lowers the HEI by reducing the canopy-deficit term.",
          tradeOff:
            "Trees take years to mature, need water and maintenance, and compete for space with utilities and built form.",
        }
      : {
          issue: "The tree canopy lever is already at its maximum setting in this scenario.",
          action:
            "Look at reducing impervious surfaces, for example permeable paving or planted ground, which this scenario does not yet model.",
          expectedBenefit: "Would lower the HEI through the impervious-surface term.",
          tradeOff:
            "De-paving changes access, drainage and maintenance arrangements and is not simulated here, so no figure is given.",
        };

  const roofRec: Recommendation =
    roofRoom > 0
      ? {
          issue:
            `The scenario adds ${fmtNum(req.coolRoofIncrease, 0)} of a possible ` +
            `${SCENARIO_LIMITS.coolRoofIncrease} percentage points of cool-roof coverage.`,
          action: "Test a larger cool-roof increase, starting with the largest roof areas.",
          expectedBenefit: "Lowers the HEI by reducing the cool-roof-deficit term.",
          tradeOff:
            "Reflective roofs can cause glare for neighbours, need cleaning to stay effective, and add no shade at street level.",
        }
      : {
          issue: "The cool-roof lever is already at its maximum setting in this scenario.",
          action:
            "Shift attention to built-up density and impervious coverage, the two heaviest HEI terms, in future planning studies.",
          expectedBenefit: "Would lower the HEI through its most heavily weighted terms.",
          tradeOff:
            "These are long-term planning changes outside this scenario, so no figure is given.",
        };

  const carbonRec: Recommendation =
    carbonDelta < 0
      ? {
          issue:
            `The selected structural specification models ${fmtSigned(carbonDelta, 0)} kg CO2e against the baseline.`,
          action:
            "Confirm the chosen concrete and steel specifications with suppliers and the project's structural engineer before relying on them.",
          expectedBenefit: "Keeps the modelled lower embodied carbon direction credible.",
          tradeOff:
            "Blended concretes can gain strength more slowly and supply varies by region; suitability is a structural engineering decision outside this tool.",
        }
      : {
          issue:
            `Embodied carbon is unchanged from the baseline at ${fmtNum(req.proposedCarbonKg, 0)} kg CO2e ` +
            `(baseline factors: ${BASELINE_FACTORS.concrete} kg CO2e/m³ concrete, ${BASELINE_FACTORS.steel} kg CO2e/kg steel).`,
          action:
            "Compare the lower-carbon concrete blends and the high-scrap steel option in Carbon Optimizer.",
          expectedBenefit: "Lowers modelled A1–A3 embodied carbon without changing material quantities.",
          tradeOff:
            "Blended concretes can gain strength more slowly and supply varies by region; suitability is a structural engineering decision outside this tool.",
        };

  // The lever with more remaining weighted headroom goes first among the heat actions.
  const heatRecs = canopyRoom * 0.2 >= roofRoom * 0.15 ? [canopyRec, roofRec] : [roofRec, canopyRec];
  const carbonFirst =
    req.proposedHei < MODERATE_THRESHOLD || (req.proposedHei < HOTSPOT_THRESHOLD && carbonDelta >= 0);
  const [first, second] = heatRecs as [Recommendation, Recommendation];
  const recommendations = carbonFirst ? [carbonRec, first, second] : [first, second, carbonRec];

  return {
    source: "rule-based",
    summary,
    keyDrivers,
    recommendations,
    dataLimitations: DATA_LIMITATIONS,
    disclaimer: DISCLAIMER,
  };
}
