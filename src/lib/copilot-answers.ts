// Deterministic answers for the Copilot query bar. Every figure comes from the engines.
import { containsForbidden } from "./advice";
import { BASELINE_FACTORS, CONCRETE_OPTIONS, STEEL_OPTIONS, compareCarbon } from "./carbon-engine";
import {
  HOTSPOT_THRESHOLD,
  RISK_BAND_LABEL,
  SCENARIO_LIMITS,
  compareHei,
  heiContributions,
} from "./engine";
import { fmtKg, fmtNum, fmtSigned, fmtTonnes } from "./format";
import type { CellSummary } from "./summary";

const pctText = (value: number | null) => (value === null ? "n/a" : `${fmtSigned(value)}%`);

function heiAnswer(s: CellSummary): string {
  return (
    `${s.cell.id} ${s.cell.name}: baseline HEI ${fmtNum(s.hei.baseline)} (${RISK_BAND_LABEL[s.hei.baselineBand]}), ` +
    `proposed HEI ${fmtNum(s.hei.proposed)} (${RISK_BAND_LABEL[s.hei.proposedBand]}), a change of ` +
    `${fmtSigned(s.hei.delta)} index points with canopy +${s.scenario.canopyIncrease} and cool roofs ` +
    `+${s.scenario.coolRoofIncrease} percentage points.`
  );
}

function carbonAnswer(s: CellSummary): string {
  const quantities = { concreteM3: s.takeoff.concreteM3, steelKg: s.takeoff.steelKg };
  const lowest = compareCarbon(quantities, {
    concrete: Math.min(...CONCRETE_OPTIONS.map((o) => o.factor)),
    steel: Math.min(...STEEL_OPTIONS.map((o) => o.factor)),
  });
  return (
    `${s.cell.id} ${s.cell.name}: ${fmtNum(s.takeoff.concreteM3, 0)} m³ of concrete and ` +
    `${fmtNum(s.takeoff.steelKg, 0)} kg of steel give a baseline of ${fmtKg(s.carbon.baselineKg)} ` +
    `(${fmtTonnes(s.carbon.baselineKg)}) at ${BASELINE_FACTORS.concrete} kg CO₂e/m³ and ${BASELINE_FACTORS.steel} kg CO₂e/kg. ` +
    `With ${s.concreteOption.name} and ${s.steelOption.name} the modelled footprint is ${fmtKg(s.carbon.alternativeKg)}, ` +
    `a change of ${fmtSigned(s.carbon.deltaKg, 0)} kg CO₂e (${pctText(s.carbon.percentChange)}). ` +
    `The lowest-factor options listed (50% GGBS slag blend with 70% Electric Arc Furnace scrap steel) would model ` +
    `${fmtKg(lowest.alternativeKg)} (${pctText(lowest.percentChange)}). Material suitability remains a structural engineering decision.`
  );
}

function leverAnswer(s: CellSummary, lever: "canopy" | "coolRoof"): string {
  const isCanopy = lever === "canopy";
  const name = isCanopy ? "tree canopy" : "cool-roof coverage";
  const current = isCanopy ? s.scenario.canopyIncrease : s.scenario.coolRoofIncrease;
  const max = isCanopy ? SCENARIO_LIMITS.canopyIncrease : SCENARIO_LIMITS.coolRoofIncrease;
  const atMax = compareHei(
    s.cell.heat,
    isCanopy ? { canopyIncrease: max, coolRoofIncrease: 0 } : { canopyIncrease: 0, coolRoofIncrease: max },
  );
  const alone = isCanopy ? s.isolated.canopyHeiDelta : s.isolated.coolRoofHeiDelta;
  const baselinePct = isCanopy ? s.cell.heat.canopy : s.cell.heat.coolRoof;
  return (
    `${s.cell.id} ${s.cell.name} has ${baselinePct}% ${name} at baseline. The current +${current} percentage points ` +
    `changes the HEI by ${fmtSigned(alone)} index points on its own. At the maximum of +${max} (capped at 100% coverage) ` +
    `the HEI would change by ${fmtSigned(atMax.delta)} points, from ${fmtNum(atMax.baseline)} to ${fmtNum(atMax.proposed)} ` +
    `(${RISK_BAND_LABEL[atMax.proposedBand]}). This lever does not change structural material quantities or embodied carbon.`
  );
}

function driversAnswer(s: CellSummary): string {
  const c = heiContributions(s.hei.proposedInputs);
  const parts = [
    { label: "built-up density", points: c.builtUp },
    { label: "impervious surfaces", points: c.impervious },
    { label: "missing tree canopy", points: c.canopyDeficit },
    { label: "missing cool roofs", points: c.coolRoofDeficit },
  ].sort((a, b) => b.points - a.points);
  return (
    `Of the proposed HEI of ${fmtNum(s.hei.proposed)} for ${s.cell.id} ${s.cell.name}: ` +
    parts.map((p) => `${p.label} ${fmtNum(p.points)} points`).join(", ") +
    "."
  );
}

function strategyAnswer(s: CellSummary): string {
  const canopyMax = compareHei(s.cell.heat, {
    canopyIncrease: SCENARIO_LIMITS.canopyIncrease,
    coolRoofIncrease: 0,
  }).delta;
  const roofMax = compareHei(s.cell.heat, {
    canopyIncrease: 0,
    coolRoofIncrease: SCENARIO_LIMITS.coolRoofIncrease,
  }).delta;
  const both = compareHei(s.cell.heat, {
    canopyIncrease: SCENARIO_LIMITS.canopyIncrease,
    coolRoofIncrease: SCENARIO_LIMITS.coolRoofIncrease,
  });
  const stronger = canopyMax <= roofMax ? "tree canopy" : "cool roofs";
  return (
    `For ${s.cell.id} ${s.cell.name}, the maximum canopy setting changes the HEI by ${fmtSigned(canopyMax)} points and the ` +
    `maximum cool-roof setting by ${fmtSigned(roofMax)} points, so ${stronger} is the stronger heat lever here. ` +
    `Both together reach HEI ${fmtNum(both.proposed)} (${RISK_BAND_LABEL[both.proposedBand]}). ` +
    `Embodied carbon is a separate lever: only the concrete and steel specification changes it ` +
    `(currently ${fmtSigned(s.carbon.deltaKg, 0)} kg CO₂e, ${pctText(s.carbon.percentChange)}). These are modelled comparisons, not achieved reductions.`
  );
}

function hotspotAnswer(all: CellSummary[]): string {
  const ranked = [...all].sort((a, b) => b.hei.proposed - a.hei.proposed);
  const hot = ranked.filter((s) => s.hei.proposed >= HOTSPOT_THRESHOLD);
  const list = (items: CellSummary[]) =>
    items.map((s) => `${s.cell.id} ${s.cell.name} (${fmtNum(s.hei.proposed)})`).join(", ");
  return hot.length > 0
    ? `${hot.length} of ${all.length} cells are hotspots (proposed HEI ≥ ${HOTSPOT_THRESHOLD}): ${list(hot)}.`
    : `No cells are hotspots under the current scenarios. Highest proposed HEI: ${list(ranked.slice(0, 3))}.`;
}

const METHOD =
  "HEI = 0.35 × built-up density + 0.30 × impervious coverage + 0.20 × (100 − tree canopy) + 0.15 × (100 − cool-roof coverage), " +
  "giving a dimensionless 0–100 index (Lower Risk below 35, Moderate Risk 35 to below 65, Higher Risk 65 and above). " +
  "Embodied carbon = concrete volume (m³) × concrete factor + steel mass (kg) × steel factor, covering stages A1–A3 only.";

const OUT_OF_SCOPE =
  "CoolBeam AI doesn't report that. Heat is expressed only as the dimensionless 0–100 Heat Exposure Index, " +
  "and no monetary figures are produced. Ask about HEI, risk bands, canopy, cool roofs or embodied carbon instead.";

/** Answers strictly from the calculation engines' outputs for the current scenario. */
export function answerQuery(question: string, selected: CellSummary, all: CellSummary[]): string {
  const q = question.toLowerCase();
  const has = (pattern: RegExp) => pattern.test(q);

  if (containsForbidden(q) || has(/\b(price|money|budget|saving|degree|hotter|cooler|warm)/)) {
    return OUT_OF_SCOPE;
  }
  if (has(/hotspot|worst|highest|rank|which cell|which neighbourhood|which neighborhood/)) {
    return hotspotAnswer(all);
  }
  if (has(/formula|method|calculat|weight|how does|how is/)) return METHOD;
  if (has(/trade|versus|\bvs\b|compare|both|combined/)) {
    return `${heiAnswer(selected)} ${carbonAnswer(selected)} Canopy and cool roofs change the HEI only; the concrete and steel specification changes embodied carbon only.`;
  }
  if (has(/best|priorit|recommend|should|first|strateg|most effective|resilien/)) {
    return strategyAnswer(selected);
  }
  if (has(/driver|why|cause|contribut/)) return driversAnswer(selected);
  if (has(/canopy|tree|shade|planting/)) return leverAnswer(selected, "canopy");
  if (has(/roof/)) return leverAnswer(selected, "coolRoof");
  if (has(/carbon|concrete|steel|material|embodied|ggbs|fly ash|slag|scrap|co2|rebar/)) {
    return carbonAnswer(selected);
  }
  if (has(/hei|heat|exposure|risk|band|index/)) return heiAnswer(selected);

  return (
    `${heiAnswer(selected)} Embodied carbon is ${fmtKg(selected.carbon.alternativeKg)} against a baseline of ` +
    `${fmtKg(selected.carbon.baselineKg)}. I can only answer from the calculation engines: try asking about canopy, ` +
    `cool roofs, heat drivers, hotspots, embodied carbon or the best strategy.`
  );
}
