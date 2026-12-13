import type { ReactNode } from "react";

import { DISCLAIMER } from "@/lib/cells";
import { cn } from "@/lib/utils";

export function Disclaimer({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground",
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-risk-moderate" />
      {DISCLAIMER}
    </p>
  );
}

interface PanelProps {
  title: string;
  eyebrow?: string;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Every panel carries the mandatory disclaimer in its footer. */
export function Panel({ title, eyebrow, description, action, children, className }: PanelProps) {
  return (
    <section className={cn("flex flex-col rounded-lg border bg-card shadow-panel", className)}>
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 border-b px-5 py-4">
        <div className="min-w-0">
          {eyebrow ? (
            <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{eyebrow}</p>
          ) : null}
          <h2 className="text-lg font-semibold">{title}</h2>
          {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </header>
      <div className="flex-1 px-5 py-4">{children}</div>
      <footer className="border-t border-dashed px-5 py-2.5">
        <Disclaimer />
      </footer>
    </section>
  );
}

export function PageIntro({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <div className="mb-6 max-w-3xl">
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{eyebrow}</p>
      <h1 className="mt-1 text-3xl font-semibold sm:text-4xl">{title}</h1>
      <p className="mt-2 text-muted-foreground">{children}</p>
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="rounded-md border bg-background/60 px-4 py-3">
      <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold tabular-nums">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
