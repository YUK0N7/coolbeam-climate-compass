import { Link } from "@tanstack/react-router";

const NAV = [
  { to: "/", label: "Overview" },
  { to: "/heat", label: "Heat Intelligence" },
  { to: "/carbon", label: "Carbon Optimizer" },
  { to: "/copilot", label: "Copilot" },
] as const;

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <img src="/favicon.svg" alt="" width={32} height={32} className="size-8 rounded-md" />
          <span className="font-display text-lg font-bold tracking-tight">
            CoolBeam <span className="rounded-sm bg-beam px-1 text-beam-foreground">AI</span>
          </span>
        </Link>
        <nav aria-label="Main" className="-mx-1 flex gap-1 overflow-x-auto">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: true }}
              className="whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
              activeProps={{ className: "bg-primary text-primary-foreground" }}
              inactiveProps={{ className: "text-muted-foreground hover:bg-secondary hover:text-foreground" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
