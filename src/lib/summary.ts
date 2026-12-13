import {
  BASELINE_FACTORS,
  compareCarbon,
  getConcreteOption,
  getSteelOption,
  type CarbonComparison,
  type MaterialOption,
} from "./carbon-engine";
import type { Cell } from "./cells";
import { compareHei, computeHei, type HeatScenario, type HeiComparison } from "./engine";

export interface Takeoff {
  concreteM3: number;
  steelKg: number;
  concreteId: string;
  steelId: string;
}

export interface CellSummary {
  cell: Cell;
  scenario: HeatScenario;
  takeoff: Takeoff;
  hei: HeiComparison;
  carbon: CarbonComparison;
  concreteOption: MaterialOption;
  steelOption: MaterialOption;
  /** Each intervention evaluated on its own, straight from the engines. */
  isolated: {
    canopyHeiDelta: number;
    coolRoofHeiDelta: number;
    concreteCarbon: CarbonComparison;
    steelCarbon: CarbonComparison;
  };
}

export function defaultTakeoff(cell: Cell): Takeoff {
  return { ...cell.takeoff, concreteId: "cem1", steelId: "bos" };
}

export const DEFAULT_SCENARIO: HeatScenario = { canopyIncrease: 0, coolRoofIncrease: 0 };

export function summariseCell(cell: Cell, scenario: HeatScenario, takeoff: Takeoff): CellSummary {
  const hei = compareHei(cell.heat, scenario);
  const concreteOption = getConcreteOption(takeoff.concreteId);
  const steelOption = getSteelOption(takeoff.steelId);
  const quantities = { concreteM3: takeoff.concreteM3, steelKg: takeoff.steelKg };
  const base = computeHei(cell.heat);
  return {
    cell,
    scenario,
    takeoff,
    hei,
    carbon: compareCarbon(quantities, { concrete: concreteOption.factor, steel: steelOption.factor }),
    concreteOption,
    steelOption,
    isolated: {
      canopyHeiDelta:
        compareHei(cell.heat, { canopyIncrease: scenario.canopyIncrease, coolRoofIncrease: 0 })
          .proposed - base,
      coolRoofHeiDelta:
        compareHei(cell.heat, { canopyIncrease: 0, coolRoofIncrease: scenario.coolRoofIncrease })
          .proposed - base,
      concreteCarbon: compareCarbon(quantities, {
        concrete: concreteOption.factor,
        steel: BASELINE_FACTORS.steel,
      }),
      steelCarbon: compareCarbon(quantities, {
        concrete: BASELINE_FACTORS.concrete,
        steel: steelOption.factor,
      }),
    },
  };
}
