import type { HeatInputs } from "./engine";
import type { MaterialQuantities } from "./carbon-engine";

export const DISCLAIMER = "Illustrative demo data — unverified";

export interface Cell {
  readonly id: string;
  readonly name: string;
  readonly heat: Readonly<HeatInputs>;
  readonly takeoff: Readonly<MaterialQuantities>;
}

const cell = (
  id: string,
  name: string,
  builtUp: number,
  impervious: number,
  canopy: number,
  coolRoof: number,
  concreteM3: number,
  steelKg: number,
): Cell =>
  Object.freeze({
    id,
    name,
    heat: Object.freeze({ builtUp, impervious, canopy, coolRoof }),
    takeoff: Object.freeze({ concreteM3, steelKg }),
  });

// Illustrative demo data — unverified. Baseline values are frozen and never mutated.
export const CELLS: readonly Cell[] = Object.freeze([
  cell("A1", "Harbour Works", 82, 88, 6, 10, 4200, 510000),
  cell("A2", "Market Quarter", 74, 80, 12, 15, 3600, 432000),
  cell("A3", "Riverside Terrace", 45, 50, 38, 25, 1900, 215000),
  cell("B1", "Rail Yard", 68, 85, 8, 5, 3100, 388000),
  cell("B2", "Civic Core", 78, 72, 18, 30, 5200, 640000),
  cell("B3", "Orchard Rise", 35, 38, 52, 20, 1400, 150000),
  cell("C1", "Mill Lane", 55, 60, 25, 12, 2300, 262000),
  cell("C2", "Greenway Commons", 12, 10, 85, 60, 450, 48000),
  cell("C3", "Lakeside Park", 20, 18, 70, 45, 800, 86000),
]);

export const DEFAULT_CELL_ID = "A1";

export function getCell(id: string): Cell {
  const found = CELLS.find((c) => c.id === id) ?? CELLS[0];
  if (!found) throw new Error("No cells defined");
  return found;
}
