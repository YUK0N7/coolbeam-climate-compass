import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

import { CELLS, DEFAULT_CELL_ID, getCell } from "@/lib/cells";
import { clampScenario, type HeatScenario } from "@/lib/engine";
import {
  DEFAULT_SCENARIO,
  defaultTakeoff,
  summariseCell,
  type CellSummary,
  type Takeoff,
} from "@/lib/summary";

interface ScenarioContextValue {
  selectedId: string;
  select: (id: string) => void;
  /** Summary for the selected cell. */
  selected: CellSummary;
  /** Summaries for all nine cells, in grid order. */
  all: CellSummary[];
  setScenario: (patch: Partial<HeatScenario>) => void;
  resetScenario: () => void;
  setTakeoff: (patch: Partial<Takeoff>) => void;
}

const ScenarioContext = createContext<ScenarioContextValue | null>(null);

// Scenario settings live beside the frozen baseline cells; the baseline itself is never edited.
export function ScenarioProvider({ children }: { children: ReactNode }) {
  const [selectedId, setSelectedId] = useState(DEFAULT_CELL_ID);
  const [scenarios, setScenarios] = useState<Record<string, HeatScenario>>({});
  const [takeoffs, setTakeoffs] = useState<Record<string, Takeoff>>({});

  const all = useMemo(
    () =>
      CELLS.map((cell) =>
        summariseCell(cell, scenarios[cell.id] ?? DEFAULT_SCENARIO, takeoffs[cell.id] ?? defaultTakeoff(cell)),
      ),
    [scenarios, takeoffs],
  );

  const setScenario = useCallback(
    (patch: Partial<HeatScenario>) =>
      setScenarios((prev) => ({
        ...prev,
        [selectedId]: clampScenario({ ...(prev[selectedId] ?? DEFAULT_SCENARIO), ...patch }),
      })),
    [selectedId],
  );

  const resetScenario = useCallback(
    () => setScenarios((prev) => ({ ...prev, [selectedId]: DEFAULT_SCENARIO })),
    [selectedId],
  );

  const setTakeoff = useCallback(
    (patch: Partial<Takeoff>) =>
      setTakeoffs((prev) => ({
        ...prev,
        [selectedId]: { ...(prev[selectedId] ?? defaultTakeoff(getCell(selectedId))), ...patch },
      })),
    [selectedId],
  );

  const value = useMemo<ScenarioContextValue>(() => {
    const selected = all.find((s) => s.cell.id === selectedId) ?? all[0];
    if (!selected) throw new Error("No cells defined");
    return { selectedId, select: setSelectedId, selected, all, setScenario, resetScenario, setTakeoff };
  }, [all, selectedId, setScenario, resetScenario, setTakeoff]);

  return <ScenarioContext.Provider value={value}>{children}</ScenarioContext.Provider>;
}

export function useScenario(): ScenarioContextValue {
  const ctx = useContext(ScenarioContext);
  if (!ctx) throw new Error("useScenario must be used inside ScenarioProvider");
  return ctx;
}
