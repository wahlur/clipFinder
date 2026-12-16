import { Clapperboard, Search } from "lucide-react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-t-[3px] border-t-accent-fill border-b border-b-foreground bg-background">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="group flex min-w-0 items-center gap-3 text-foreground"
          aria-label="ClipFinder home"
        >
          <span className="flex size-9 shrink-0 items-center justify-center border border-foreground bg-accent-fill text-accent-fill-fg shadow-[3px_3px_0_var(--cf-hard-shadow)] transition-transform duration-150 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5">
            <Clapperboard className="size-4" aria-hidden="true" />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="font-display text-[22px] uppercase leading-none tracking-[0.02em]">
              ClipFinder
            </span>
            <span className="mt-1 hidden font-mono text-[9px] font-medium uppercase tracking-[0.18em] text-muted sm:block">
              Twitch clip index / desk 01
            </span>
          </span>
        </a>

        <div className="flex items-center gap-2 sm:gap-3">
          <span className="hidden items-center gap-2 border border-border px-2.5 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted lg:inline-flex">
            <span className="cf-live-dot" aria-hidden="true" />
            Helix live
          </span>
          <a
            href="#search"
            className="cf-btn cf-btn-primary h-9 px-3.5 text-xs sm:px-4"
          >
            <Search className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Search clips</span>
            <span className="sm:hidden">Search</span>
          </a>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
