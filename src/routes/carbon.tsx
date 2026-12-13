import { createFileRoute } from "@tanstack/react-router";

import { CellGrid } from "@/components/cell-grid";
import { PageIntro, Panel } from "@/components/panel";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useScenario } from "@/hooks/use-scenario";
import { CONCRETE_OPTIONS, STEEL_OPTIONS, type MaterialOption } from "@/lib/carbon-engine";
import { fmtKg, fmtNum, fmtSigned, fmtTonnes } from "@/lib/format";
import { cn } from "@/lib/utils";

const TITLE = "Carbon Optimizer — CoolBeam AI";
const DESCRIPTION =
  "Compare cradle-to-gate (A1–A3) embodied carbon of concrete and steel specifications from physical material quantities.";

export const Route = createFileRoute("/carbon")({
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
  component: CarbonOptimizer,
});

const toQuantity = (raw: string) => {
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : 0;
};

function OptionGroup(props: {
  legend: string;
  name: string;
  unit: string;
  options: readonly MaterialOption[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold">{props.legend}</legend>
      <div className="mt-2 space-y-2">
        {props.options.map((option) => {
          const checked = option.id === props.value;
          return (
            <label
              key={option.id}
              className={cn(
                "grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md border px-3 py-2.5 text-sm",
                checked ? "border-primary bg-accent" : "bg-background/60 hover:bg-secondary",
              )}
            >
              <input
                type="radio"
                name={props.name}
                value={option.id}
                checked={checked}
                onChange={() => props.onChange(option.id)}
                className="accent-primary"
              />
              <span className="font-medium">{option.name}</span>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {option.factor} {props.unit}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function CarbonOptimizer() {
  const { selected, setTakeoff } = useScenario();
  const { cell, takeoff, carbon } = selected;
  const reduced = carbon.deltaKg < 0;

  return (
    <>
      <PageIntro eyebrow="Carbon Optimizer" title="Compare structural material specifications">
        Embodied carbon is calculated only from physical quantities: concrete volume in m³ and steel mass
        in kg, across lifecycle stages A1–A3.
      </PageIntro>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="flex flex-col gap-6">
          <Panel eyebrow="Selected cell" title={`${cell.id} ${cell.name}`} description="Choose the cell this takeoff belongs to.">
            <CellGrid compact />
          </Panel>

          <Panel
            eyebrow="Material takeoff"
            title="Structural quantities"
            description="Enter the measured quantities for the selected cell."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="concrete-volume">Concrete volume (m³)</Label>
                <Input
                  id="concrete-volume"
                  type="number"
                  min={0}
                  step="any"
                  inputMode="decimal"
                  value={takeoff.concreteM3}
                  onChange={(e) => setTakeoff({ concreteM3: toQuantity(e.target.value) })}
                  className="mt-1.5 font-mono"
                />
              </div>
              <div>
                <Label htmlFor="steel-mass">Rebar / steel mass (kg)</Label>
                <Input
                  id="steel-mass"
                  type="number"
                  min={0}
                  step="any"
                  inputMode="decimal"
                  value={takeoff.steelKg}
                  onChange={(e) => setTakeoff({ steelKg: toQuantity(e.target.value) })}
                  className="mt-1.5 font-mono"
                />
              </div>
            </div>
          </Panel>
        </div>

        <div className="flex flex-col gap-6">
          <Panel
            eyebrow="Low-carbon material alternatives"
            title="Concrete and steel specification"
            description="Emission factors are fixed per option and never estimated."
          >
            <div className="grid gap-5 md:grid-cols-2">
              <OptionGroup
                legend="Concrete"
                name="concrete-option"
                unit="kg CO₂e/m³"
                options={CONCRETE_OPTIONS}
                value={takeoff.concreteId}
                onChange={(concreteId) => setTakeoff({ concreteId })}
              />
              <OptionGroup
                legend="Steel"
                name="steel-option"
                unit="kg CO₂e/kg"
                options={STEEL_OPTIONS}
                value={takeoff.steelId}
                onChange={(steelId) => setTakeoff({ steelId })}
              />
            </div>
          </Panel>

          <Panel eyebrow="Comparison and reduction" title="Baseline vs optimized footprint">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-md border bg-background/60 p-4" data-testid="baseline-carbon">
                <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Baseline</p>
                <p className="font-display text-2xl font-semibold tabular-nums">{fmtKg(carbon.baselineKg)}</p>
                <p className="font-mono text-sm tabular-nums text-muted-foreground">{fmtTonnes(carbon.baselineKg)}</p>
              </div>
              <div className="rounded-md border bg-background/60 p-4" data-testid="optimized-carbon">
                <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Optimized</p>
                <p className="font-display text-2xl font-semibold tabular-nums">{fmtKg(carbon.alternativeKg)}</p>
                <p className="font-mono text-sm tabular-nums text-muted-foreground">{fmtTonnes(carbon.alternativeKg)}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <p className="font-mono text-sm tabular-nums" data-testid="carbon-delta">
                Net carbon delta: {fmtSigned(carbon.deltaKg, 0)} kg CO₂e ({fmtSigned(carbon.deltaKg / 1000, 2)} t CO₂e)
              </p>
              <span
                data-testid="carbon-badge"
                className={cn(
                  "rounded-full border px-3 py-1 font-mono text-sm font-medium tabular-nums",
                  reduced ? "border-risk-lower bg-risk-lower-soft text-risk-lower-ink" : "bg-secondary",
                )}
              >
                {carbon.percentChange === null
                  ? "No baseline to compare"
                  : reduced
                    ? `${fmtNum(Math.abs(carbon.percentChange))}% reduction`
                    : "0.0% reduction"}
              </span>
            </div>
            <p className="mt-4 rounded-md border border-dashed bg-muted px-3 py-2 text-sm text-muted-foreground">
              Note: tree canopy and cool-roof interventions do not change structural material quantities, so
              they have no effect on this footprint. Modelled comparison only; material suitability must be
              confirmed by a structural engineer.
            </p>
          </Panel>
        </div>
      </div>
    </>
  );
}
