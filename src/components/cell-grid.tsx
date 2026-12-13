import { BAND_STYLES, HeiBadge } from "@/components/hei-badge";
import { useScenario } from "@/hooks/use-scenario";
import { RISK_BAND_LABEL } from "@/lib/engine";
import { fmtNum } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Interactive 3×3 grid (A1–C3). Clicking a cell selects it everywhere in the studio. */
export function CellGrid({ compact = false }: { compact?: boolean }) {
  const { all, selectedId, select } = useScenario();
  return (
    <div role="group" aria-label="Neighbourhood grid" className="grid grid-cols-3 gap-2">
      {all.map((s) => {
        const active = s.cell.id === selectedId;
        const band = s.hei.proposedBand;
        return (
          <button
            key={s.cell.id}
            type="button"
            aria-pressed={active}
            aria-label={`${s.cell.id} ${s.cell.name}, HEI ${fmtNum(s.hei.proposed)}, ${RISK_BAND_LABEL[band]}`}
            onClick={() => select(s.cell.id)}
            className={cn(
              "flex flex-col items-start gap-1.5 rounded-md border-2 text-left transition-shadow outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
              compact ? "p-2" : "min-h-28 p-3",
              BAND_STYLES[band].soft,
              active ? "shadow-panel ring-3 ring-primary" : "opacity-90 hover:opacity-100",
            )}
          >
            <span className="font-mono text-xs font-semibold">{s.cell.id}</span>
            <span className={cn("font-display font-semibold leading-tight", compact ? "text-xs" : "text-sm")}>
              {s.cell.name}
            </span>
            {compact ? (
              <span className="font-mono text-[11px] tabular-nums">HEI {fmtNum(s.hei.proposed)}</span>
            ) : (
              <>
                <HeiBadge hei={s.hei.proposed} className="mt-auto bg-card" />
                <span className="text-[11px] font-medium">{RISK_BAND_LABEL[band]}</span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
