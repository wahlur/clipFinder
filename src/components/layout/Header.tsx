import { Clapperboard, Search } from "lucide-react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="flex min-w-0 items-center gap-2.5 text-foreground"
          aria-label="ClipFinder home"
        >
          <Clapperboard className="size-5 text-accent" aria-hidden="true" />
          <span className="text-[17px] font-semibold">
            ClipFinder
          </span>
        </a>

        <div className="flex items-center gap-2">
          <a
            href="#search"
            className="cf-btn cf-btn-secondary h-9 px-3 text-[13px]"
          >
            <Search aria-hidden="true" />
            <span className="hidden sm:inline">Search clips</span>
            <span className="sm:hidden">Search</span>
          </a>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
