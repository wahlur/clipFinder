import { Clapperboard } from "lucide-react";

const NAV_ITEMS = [
  { href: "#search", label: "Search" },
  { href: "#results", label: "Results" },
  { href: "#roadmap", label: "Roadmap" },
];

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="flex min-w-0 items-center gap-2.5 text-foreground"
          aria-label="ClipFinder home"
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-[2px] bg-foreground text-[#fafafa]">
            <Clapperboard className="size-4" aria-hidden="true" />
          </span>
          <span className="text-[13px] font-semibold uppercase tracking-[0.12em]">
            ClipFinder
          </span>
        </a>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-7 text-xs text-muted md:flex"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="transition-colors hover:text-foreground"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <span className="hidden items-center border border-border px-2 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-muted sm:inline-flex">
            Phase 4
          </span>
          <a href="#search" className="cf-btn cf-btn-primary h-8 px-3 text-xs">
            <span className="hidden sm:inline">Search clips</span>
            <span className="sm:hidden">Search</span>
          </a>
        </div>
      </div>
    </header>
  );
}
