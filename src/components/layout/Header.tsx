import { Clapperboard } from "lucide-react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="flex min-w-0 items-center gap-2.5 text-foreground"
          aria-label="ClipFinder home"
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-[2px] bg-foreground text-background">
            <Clapperboard className="size-4" aria-hidden="true" />
          </span>
          <span className="text-[13px] font-semibold uppercase tracking-[0.12em]">
            ClipFinder
          </span>
        </a>

        <div className="flex items-center gap-2">
          <a href="#search" className="cf-btn cf-btn-primary h-8 px-3 text-xs">
            <span className="hidden sm:inline">Search clips</span>
            <span className="sm:hidden">Search</span>
          </a>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
