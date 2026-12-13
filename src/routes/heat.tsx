import { createFileRoute } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";

import { AdviceCard } from "@/components/advice-card";
import { CellGrid } from "@/components/cell-grid";
import { BandLegend, HeiBadge } from "@/components/hei-badge";
import { PageIntro, Panel } from "@/components/panel";
import { Button } from "@/components/ui/button";
import { useScenario } from "@/hooks/use-scenario";
import { SCENARIO_LIMITS } from "@/lib/engine";
import { fmtNum, fmtSigned } from "@/lib/format";
import { cn } from "@/lib/utils";

const TITLE = "Heat Intelligence — CoolBeam AI";
const DESCRIPTION =
  "Select a neighbourhood cell, simulate added tree canopy and cool roofs, and compare baseline and proposed Heat Exposure Index.";

export const Route = createFileRoute("/heat")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HeatStudio,
});

function ScenarioSlider(props: {
  id: string;
  label: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={props.id} className="text-sm font-medium">
          {props.label}
        </label>
        <output htmlFor={props.id} className="font-mono text-sm tabular-nums">
          +{props.value} pp
        </output>
      </div>
      <input
        id={props.id}
        type="range"
        min={0}
        max={props.max}
        step={1}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
        className="mt-2 w-full accent-primary"
      />
      <div className="flex justify-between font-mono text-[11px] text-muted-foreground">
        <span>+0</span>
        <span>+{props.max} percentage points</span>
      </div>
    </div>
  );
}

function HeatStudio() {
  const { selected, setScenario, resetScenario } = useScenario();
  const { cell, hei, scenario } = selected;
  const rows = [
    { label: "Built-up density (B)", baseline: cell.heat.builtUp, proposed: hei.proposedInputs.builtUp },
    { label: "Impervious surface coverage (I)", baseline: cell.heat.impervious, proposed: hei.proposedInputs.impervious },
    { label: "Tree canopy coverage (V)", baseline: cell.heat.canopy, proposed: hei.proposedInputs.canopy },
    { label: "Cool-roof coverage (R)", baseline: cell.heat.coolRoof, proposed: hei.proposedInputs.coolRoof },
  ];
  const improved = hei.delta < 0;

  return (
    <>
      <PageIntro eyebrow="Heat Intelligence Studio" title="Simulate heat exposure scenarios">
        Choose a cell, add tree canopy and cool roofs, and see the Heat Exposure Index recalculate
        instantly. The baseline is never altered.
      </PageIntro>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          eyebrow="Step 1"
          title="Neighbourhood grid"
          description="Each cell shows its current (proposed) HEI. Select one to load its parameters."
        >
          <CellGrid />
          <div className="mt-4">
            <BandLegend />
          </div>
        </Panel>

        <div className="flex flex-col gap-6">
          <Panel
            eyebrow={`Cell ${cell.id}`}
            title={`${cell.name} parameters`}
            action={
              <Button variant="outline" size="sm" onClick={resetScenario}>
                <RotateCcw aria-hidden />
                Reset to baseline
              </Button>
            }
          >
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="pb-2 font-medium">Indicator</th>
                  <th className="pb-2 text-right font-medium">Baseline</th>
                  <th className="pb-2 text-right font-medium">Proposed</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((row) => (
                  <tr key={row.label}>
                    <td className="py-2">{row.label}</td>
                    <td className="py-2 text-right font-mono tabular-nums">{row.baseline}%</td>
                    <td
                      className={cn(
                        "py-2 text-right font-mono tabular-nums",
                        row.proposed !== row.baseline && "font-semibold text-risk-lower-ink",
                      )}
                    >
                      {row.proposed}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-5 space-y-5 border-t pt-5">
              <ScenarioSlider
                id="canopy-slider"
                label="Tree canopy increase"
                value={scenario.canopyIncrease}
                max={SCENARIO_LIMITS.canopyIncrease}
                onChange={(canopyIncrease) => setScenario({ canopyIncrease })}
              />
              <ScenarioSlider
                id="coolroof-slider"
                label="Cool-roof coverage increase"
                value={scenario.coolRoofIncrease}
                max={SCENARIO_LIMITS.coolRoofIncrease}
                onChange={(coolRoofIncrease) => setScenario({ coolRoofIncrease })}
              />
              <p className="text-xs text-muted-foreground">
                Increases are in percentage points and adjusted coverage is capped at 100%.
              </p>
            </div>
          </Panel>

          <Panel eyebrow="Live comparison" title="Baseline vs proposed HEI">
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
              <div className="rounded-md border bg-background/60 p-4" data-testid="baseline-hei">
                <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Baseline HEI</p>
                <p className="font-display text-4xl font-semibold tabular-nums">{fmtNum(hei.baseline)}</p>
                <HeiBadge hei={hei.baseline} showBand className="mt-2" />
              </div>
              <span aria-hidden className="font-mono text-xl text-muted-foreground">
                →
              </span>
              <div className="rounded-md border bg-background/60 p-4" data-testid="proposed-hei">
                <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Proposed HEI</p>
                <p className="font-display text-4xl font-semibold tabular-nums">{fmtNum(hei.proposed)}</p>
                <HeiBadge hei={hei.proposed} showBand className="mt-2" />
              </div>
            </div>
            <p
              data-testid="hei-delta"
              className={cn(
                "mt-4 inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-sm tabular-nums",
                improved ? "border-risk-lower bg-risk-lower-soft text-risk-lower-ink" : "bg-secondary",
              )}
            >
              <span aria-hidden>{improved ? "▼" : "■"}</span>
              {fmtSigned(hei.delta)} HEI points
              <span className="font-sans text-xs">{improved ? "lower modelled exposure" : "no change from baseline"}</span>
            </p>
          </Panel>
        </div>
      </div>

      <div className="mt-6">
        <AdviceCard />
      </div>
    </>
  );
}
