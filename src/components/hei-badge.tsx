import { RISK_BAND_LABEL, riskBand, type RiskBand } from "@/lib/engine";
import { fmtNum } from "@/lib/format";
import { cn } from "@/lib/utils";

export const BAND_STYLES: Record<RiskBand, { soft: string; dot: string }> = {
  lower: { soft: "bg-risk-lower-soft text-risk-lower-ink border-risk-lower", dot: "bg-risk-lower" },
  moderate: {
    soft: "bg-risk-moderate-soft text-risk-moderate-ink border-risk-moderate",
    dot: "bg-risk-moderate",
  },
  higher: { soft: "bg-risk-higher-soft text-risk-higher-ink border-risk-higher", dot: "bg-risk-higher" },
};

export function HeiBadge({ hei, showBand = false, className }: { hei: number; showBand?: boolean; className?: string }) {
  const band = riskBand(hei);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-xs font-medium tabular-nums",
        BAND_STYLES[band].soft,
        className,
      )}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", BAND_STYLES[band].dot)} />
      HEI {fmtNum(hei)}
      {showBand ? <span className="font-sans">· {RISK_BAND_LABEL[band]}</span> : null}
    </span>
  );
}

export function BandLegend() {
  const items: { band: RiskBand; range: string }[] = [
    { band: "lower", range: "below 35" },
    { band: "moderate", range: "35 to below 65" },
    { band: "higher", range: "65 and above" },
  ];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {items.map(({ band, range }) => (
        <li key={band} className="inline-flex items-center gap-1.5">
          <span aria-hidden className={cn("size-2 rounded-full", BAND_STYLES[band].dot)} />
          {RISK_BAND_LABEL[band]} ({range})
        </li>
      ))}
    </ul>
  );
}
