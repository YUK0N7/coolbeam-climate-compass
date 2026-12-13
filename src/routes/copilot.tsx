import { createFileRoute } from "@tanstack/react-router";
import { Copy, Download, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AdviceCard } from "@/components/advice-card";
import { CellGrid } from "@/components/cell-grid";
import { Disclaimer, PageIntro, Panel } from "@/components/panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useScenario } from "@/hooks/use-scenario";
import { answerQuery } from "@/lib/copilot-answers";
import { buildScenarioExport, scenarioExportText } from "@/lib/export";
import { fmtNum, fmtSigned } from "@/lib/format";
import type { CellSummary } from "@/lib/summary";

const TITLE = "Copilot — CoolBeam AI";
const DESCRIPTION =
  "Weigh heat exposure against embodied carbon, ask questions answered from the calculation engines, and export the scenario.";

export const Route = createFileRoute("/copilot")({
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
  component: Copilot,
});

const pct = (delta: number, baseline: number) =>
  baseline > 0 ? `${fmtSigned((delta / baseline) * 100)}%` : "n/a";

function matrixRows(s: CellSummary) {
  const noCarbon = "0 kg CO₂e (quantities unchanged)";
  const carbonCell = (deltaKg: number, percent: number | null) =>
    `${fmtSigned(deltaKg, 0)} kg CO₂e${percent === null ? "" : ` (${fmtSigned(percent)}%)`}`;
  const heiCell = (delta: number) => `${fmtSigned(delta)} pts (${pct(delta, s.hei.baseline)})`;
  return [
    {
      name: "Tree canopy",
      setting: `+${s.scenario.canopyIncrease} pp`,
      hei: heiCell(s.isolated.canopyHeiDelta),
      carbon: noCarbon,
      note: "Slow to mature; needs water, space and upkeep.",
    },
    {
      name: "Cool roofs",
      setting: `+${s.scenario.coolRoofIncrease} pp`,
      hei: heiCell(s.isolated.coolRoofHeiDelta),
      carbon: noCarbon,
      note: "Possible glare; no shade at street level.",
    },
    {
      name: "Concrete specification",
      setting: s.concreteOption.name,
      hei: "0.0 pts (not a heat lever)",
      carbon: carbonCell(s.isolated.concreteCarbon.deltaKg, s.isolated.concreteCarbon.percentChange),
      note: "Blends can gain strength more slowly; engineer to confirm.",
    },
    {
      name: "Steel specification",
      setting: s.steelOption.name,
      hei: "0.0 pts (not a heat lever)",
      carbon: carbonCell(s.isolated.steelCarbon.deltaKg, s.isolated.steelCarbon.percentChange),
      note: "Depends on scrap-based supply being available.",
    },
    {
      name: "Combined scenario",
      setting: "All of the above",
      hei: heiCell(s.hei.delta),
      carbon: carbonCell(s.carbon.deltaKg, s.carbon.percentChange),
      note: "Heat and carbon levers act independently.",
    },
  ];
}

const SUGGESTIONS = [
  "What is the best strategy for this cell?",
  "How much does tree canopy help?",
  "Which cells are hotspots?",
  "How much embodied carbon can I reduce?",
];

interface Exchange {
  id: number;
  question: string;
  answer: string;
}

function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Copilot() {
  const { selected, all } = useScenario();
  const [question, setQuestion] = useState("");
  const [log, setLog] = useState<Exchange[]>([]);
  const [format, setFormat] = useState<"json" | "text">("json");

  const ask = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setLog((prev) => [
      ...prev,
      { id: prev.length + 1, question: trimmed, answer: answerQuery(trimmed, selected, all) },
    ]);
    setQuestion("");
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    ask(question);
  };

  const exportContent =
    format === "json" ? JSON.stringify(buildScenarioExport(selected), null, 2) : scenarioExportText(selected);
  const filename = `coolbeam-${selected.cell.id.toLowerCase()}-scenario.${format === "json" ? "json" : "txt"}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(exportContent);
      toast.success("Scenario summary copied");
    } catch {
      toast.error("Couldn't copy. Select the text and copy it manually.");
    }
  };

  return (
    <>
      <PageIntro eyebrow="Copilot" title="Multi-criteria synthesis">
        Weigh heat exposure against embodied carbon for {selected.cell.id} {selected.cell.name}, ask questions
        answered from the calculation results, and export the scenario.
      </PageIntro>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]">
        <Panel eyebrow="Selected cell" title={`${selected.cell.id} ${selected.cell.name}`}>
          <CellGrid compact />
          <dl className="mt-4 space-y-1 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Proposed HEI</dt>
              <dd className="font-mono tabular-nums">{fmtNum(selected.hei.proposed)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Canopy / cool roofs</dt>
              <dd className="font-mono tabular-nums">
                +{selected.scenario.canopyIncrease} / +{selected.scenario.coolRoofIncrease} pp
              </dd>
            </div>
          </dl>
        </Panel>

        <Panel
          eyebrow="Trade-off matrix"
          title="Thermal exposure vs embodied carbon"
          description="Each selected intervention evaluated on its own, then combined. Changes are against the baseline."
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="pb-2 pr-3 font-medium">Intervention</th>
                  <th className="pb-2 pr-3 font-medium">Setting</th>
                  <th className="pb-2 pr-3 font-medium">HEI change</th>
                  <th className="pb-2 pr-3 font-medium">Embodied carbon change</th>
                  <th className="pb-2 font-medium">Trade-off</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {matrixRows(selected).map((row) => (
                  <tr key={row.name} className="align-top last:font-semibold">
                    <th scope="row" className="py-2 pr-3 text-left font-medium">
                      {row.name}
                    </th>
                    <td className="py-2 pr-3">{row.setting}</td>
                    <td className="py-2 pr-3 font-mono text-xs tabular-nums">{row.hei}</td>
                    <td className="py-2 pr-3 font-mono text-xs tabular-nums">{row.carbon}</td>
                    <td className="py-2 font-normal text-muted-foreground">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <div className="mt-6">
        <AdviceCard />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel
          eyebrow="Interactive query bar"
          title="Ask about this scenario"
          description="Answers come strictly from the calculation engines' outputs for the current scenario."
        >
          <form onSubmit={onSubmit} className="flex gap-2">
            <Input
              aria-label="Your question"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. How much does tree canopy help?"
              maxLength={300}
            />
            <Button type="submit" disabled={!question.trim()}>
              <Send aria-hidden />
              Ask
            </Button>
          </form>
          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => ask(suggestion)}
                className="rounded-full border bg-background/60 px-3 py-1 text-xs hover:bg-secondary"
              >
                {suggestion}
              </button>
            ))}
          </div>
          <ol aria-live="polite" className="mt-4 space-y-3">
            {[...log].reverse().map((item) => (
              <li key={item.id} className="rounded-md border bg-background/60 p-3 text-sm" data-testid="copilot-answer">
                <p className="font-semibold">{item.question}</p>
                <p className="mt-1">{item.answer}</p>
                <Disclaimer className="mt-2" />
              </li>
            ))}
          </ol>
        </Panel>

        <Panel
          eyebrow="Scenario export"
          title="Export this scenario"
          description="Baseline values, scenario settings, resulting HEI and embodied carbon changes."
          action={
            <div role="group" aria-label="Export format" className="flex rounded-md border p-0.5">
              {(["json", "text"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={format === option}
                  onClick={() => setFormat(option)}
                  className={
                    format === option
                      ? "rounded-sm bg-primary px-2.5 py-1 text-xs font-medium uppercase text-primary-foreground"
                      : "rounded-sm px-2.5 py-1 text-xs font-medium uppercase text-muted-foreground"
                  }
                >
                  {option}
                </button>
              ))}
            </div>
          }
        >
          <pre
            data-testid="export-preview"
            className="max-h-80 overflow-auto rounded-md bg-muted p-3 font-mono text-xs leading-relaxed"
          >
            {exportContent}
          </pre>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              onClick={() => download(filename, exportContent, format === "json" ? "application/json" : "text/plain")}
            >
              <Download aria-hidden />
              Download {format === "json" ? "JSON" : "text"}
            </Button>
            <Button variant="outline" onClick={copy}>
              <Copy aria-hidden />
              Copy
            </Button>
          </div>
        </Panel>
      </div>
    </>
  );
}
