import { createFileRoute, Link } from "@tanstack/react-router";

import { BAND_STYLES, BandLegend, HeiBadge } from "@/components/hei-badge";
import { PageIntro, Panel, Stat } from "@/components/panel";
import { useScenario } from "@/hooks/use-scenario";
import { BASELINE_FACTORS } from "@/lib/carbon-engine";
import { HOTSPOT_THRESHOLD, RISK_BAND_LABEL } from "@/lib/engine";
import { fmtNum, fmtTonnes } from "@/lib/format";
import { cn } from "@/lib/utils";

const TITLE = "Overview — CoolBeam AI";
const DESCRIPTION =
  "District overview across nine neighbourhood cells: average Heat Exposure Index, hotspot count and baseline embodied carbon.";

export const Route = createFileRoute("/")({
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
  component: Overview,
});

const STEPS = [
  {
    to: "/heat",
    title: "Select neighbourhood",
    body: "Pick one of the nine grid cells (A1–C3) to load its built-up density, impervious coverage, tree canopy and cool-roof coverage.",
    cta: "Open Heat Intelligence",
  },
  {
    to: "/heat",
    title: "Simulate canopy and cool roofs",
    body: "Move the tree canopy and cool-roof sliders and watch the proposed Heat Exposure Index recalculate against the baseline.",
    cta: "Run a scenario",
  },
  {
    to: "/carbon",
    title: "Optimize structural concrete and steel specs",
    body: "Enter concrete volume and steel mass, then compare lower-carbon material specifications against the baseline.",
    cta: "Open Carbon Optimizer",
  },
] as const;

function Overview() {
  const { all } = useScenario();
  // The overview always reports the immutable baseline.
  const averageHei = all.reduce((sum, s) => sum + s.hei.baseline, 0) / all.length;
  const hotspots = all.filter((s) => s.hei.baseline >= HOTSPOT_THRESHOLD);
  const totalCarbon = all.reduce((sum, s) => sum + s.carbon.baselineKg, 0);

  return (
    <>
      <PageIntro eyebrow="Overview" title="Climate resilience and embodied carbon studio">
        CoolBeam AI helps urban planners and architects compare heat exposure scenarios and structural
        material choices across a nine-cell district.
      </PageIntro>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel
          eyebrow="Grid summary"
          title="District baseline"
          description="Baseline values for all nine cells, before any scenario is applied."
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Average HEI" value={fmtNum(averageHei)} hint="Dimensionless 0–100 index" />
            <Stat
              label="Hotspots"
              value={`${hotspots.length} of ${all.length}`}
              hint={`Cells with HEI ≥ ${HOTSPOT_THRESHOLD}`}
            />
            <Stat label="Baseline carbon" value={fmtTonnes(totalCarbon)} hint="A1–A3, all nine cells" />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {all.map((s) => (
              <div
                key={s.cell.id}
                className={cn("rounded-md border-2 p-3", BAND_STYLES[s.hei.baselineBand].soft)}
              >
                <p className="font-mono text-xs font-semibold">{s.cell.id}</p>
                <p className="font-display text-sm font-semibold leading-tight">{s.cell.name}</p>
                <HeiBadge hei={s.hei.baseline} className="mt-2 bg-card" />
                <p className="mt-1 text-[11px] font-medium">{RISK_BAND_LABEL[s.hei.baselineBand]}</p>
                <p className="mt-1 font-mono text-[11px] tabular-nums">{fmtTonnes(s.carbon.baselineKg)}</p>
              </div>
            ))}
          </div>
          <div className="mt-4">
            <BandLegend />
          </div>
        </Panel>

        <div className="flex flex-col gap-6">
          <Panel eyebrow="Workflow guide" title="Three steps">
            <ol className="space-y-4">
              {STEPS.map((step, index) => (
                <li key={step.title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                  <span className="flex size-8 items-center justify-center rounded-full bg-beam font-mono text-sm font-semibold text-beam-foreground">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="font-semibold">{step.title}</h3>
                    <p className="mt-0.5 text-sm text-muted-foreground">{step.body}</p>
                    <Link to={step.to} className="mt-1 inline-block text-sm font-medium text-primary underline underline-offset-4">
                      {step.cta}
                    </Link>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-sm text-muted-foreground">
              Then open{" "}
              <Link to="/copilot" className="font-medium text-primary underline underline-offset-4">
                Copilot
              </Link>{" "}
              to weigh both together and export the scenario.
            </p>
          </Panel>
        </div>
      </div>

      <Panel eyebrow="Methodology" title="How the numbers are produced" className="mt-6">
        <div className="grid gap-6 md:grid-cols-3">
          <div>
            <h3 className="font-semibold">Heat Exposure Index weighting</h3>
            <p className="mt-2 rounded-md bg-muted px-3 py-2 font-mono text-xs">
              HEI = 0.35×B + 0.30×I + 0.20×(100 − V) + 0.15×(100 − R)
            </p>
            <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
              <li>B: built-up density (%), weight 0.35</li>
              <li>I: impervious surface coverage (%), weight 0.30</li>
              <li>V: tree canopy coverage (%), weight 0.20 on the shortfall</li>
              <li>R: cool-roof coverage (%), weight 0.15 on the shortfall</li>
            </ul>
            <p className="mt-2 text-sm text-muted-foreground">
              The result is a dimensionless 0–100 index, not a physical reading.
            </p>
          </div>
          <div>
            <h3 className="font-semibold">A1–A3 lifecycle boundary</h3>
            <p className="mt-2 rounded-md bg-muted px-3 py-2 font-mono text-xs">
              kg CO₂e = concrete m³ × factor + steel kg × factor
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Embodied carbon is cradle-to-gate only: raw material supply (A1), transport to the
              manufacturer (A2) and manufacturing (A3). It is calculated strictly from concrete volume and
              steel mass. Baseline factors are {BASELINE_FACTORS.concrete} kg CO₂e/m³ for concrete and{" "}
              {BASELINE_FACTORS.steel} kg CO₂e/kg for steel.
            </p>
          </div>
          <div>
            <h3 className="font-semibold">Illustrative demo data</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Every cell value, quantity and emission factor in this studio is illustrative demo data and
              has not been verified against observations. Scenarios are modelled comparisons and do not
              represent achieved environmental reductions. Material suitability is a structural
              engineering decision outside this tool.
            </p>
          </div>
        </div>
      </Panel>
    </>
  );
}
