import { useMutation } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { useEffect } from "react";

import { Panel } from "@/components/panel";
import { Button } from "@/components/ui/button";
import { useScenario } from "@/hooks/use-scenario";
import {
  buildAdviceRequest,
  buildRuleBasedAdvice,
  type AdviceRequest,
  type AdviceResponse,
} from "@/lib/advice";

async function requestAdvice(payload: AdviceRequest): Promise<AdviceResponse> {
  try {
    const res = await fetch("/api/climate-advice", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`Advice request failed (${res.status})`);
    return (await res.json()) as AdviceResponse;
  } catch {
    // Network or service unavailable: answer from the built-in rules instead.
    return buildRuleBasedAdvice(payload);
  }
}

const FIELDS = [
  { key: "issue", label: "Identified issue" },
  { key: "action", label: "Recommended action" },
  { key: "expectedBenefit", label: "Expected direction of benefit" },
  { key: "tradeOff", label: "Important trade-off" },
] as const;

export function AdviceCard() {
  const { selected } = useScenario();
  const payload = buildAdviceRequest(selected);
  const signature = JSON.stringify(payload);
  const { mutate, reset, data, isPending, variables } = useMutation({ mutationFn: requestAdvice });

  // Guidance belongs to one exact scenario: clear it when any input changes.
  useEffect(() => {
    reset();
  }, [signature, reset]);

  const advice = data && variables && JSON.stringify(variables) === signature ? data : undefined;

  return (
    <Panel
      eyebrow="AI Resilience Copilot"
      title="AI guidance"
      description={`Explains the calculated results for ${selected.cell.id} ${selected.cell.name} and gives exactly three prioritised recommendations.`}
      action={
        <Button onClick={() => mutate(payload)} disabled={isPending}>
          <Sparkles aria-hidden />
          {isPending ? "Generating…" : "Generate AI Guidance"}
        </Button>
      }
    >
      {isPending ? (
        <p role="status" className="text-sm text-muted-foreground">
          Reading the calculated indicators and drafting guidance…
        </p>
      ) : advice ? (
        <div className="space-y-5" data-testid="advice-result">
          <p className="inline-flex rounded-full border bg-secondary px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider">
            {advice.source === "ai" ? "AI-generated guidance" : "Rule-based guidance (AI unavailable)"}
          </p>
          <div>
            <h3 className="text-sm font-semibold">Summary</h3>
            <p className="mt-1 text-sm">{advice.summary}</p>
          </div>
          <div>
            <h3 className="text-sm font-semibold">Key heat drivers</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
              {advice.keyDrivers.map((driver) => (
                <li key={driver}>{driver}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold">Prioritised recommendations</h3>
            <ol className="mt-2 grid gap-3 lg:grid-cols-3">
              {advice.recommendations.map((rec, index) => (
                <li key={rec.issue} className="rounded-md border bg-background/60 p-4">
                  <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                    Priority {index + 1}
                  </p>
                  <dl className="mt-2 space-y-2 text-sm">
                    {FIELDS.map((field) => (
                      <div key={field.key}>
                        <dt className="text-xs font-semibold text-muted-foreground">{field.label}</dt>
                        <dd>{rec[field.key]}</dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-md border border-dashed bg-muted px-4 py-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Data limitations</h3>
            <p className="mt-1 text-sm">{advice.dataLimitations}</p>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Guidance is written from the calculation results only. If the AI service can't be reached, built-in
          rule-based guidance is shown instead.
        </p>
      )}
    </Panel>
  );
}
