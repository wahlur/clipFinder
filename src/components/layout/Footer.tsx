import { ExternalLink } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="font-medium uppercase tracking-[0.12em] text-foreground">
            ClipFinder
          </span>
          <span aria-hidden="true" className="text-border-strong">
            /
          </span>
          <span>Phase 4 — clipboard URL export</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <a
            href="https://dev.twitch.tv/docs/api/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
          >
            Twitch API docs
            <ExternalLink className="size-3" aria-hidden="true" />
          </a>
          <a
            href="https://www.twitch.tv/p/en/legal/developer-agreement/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
          >
            Developer agreement
            <ExternalLink className="size-3" aria-hidden="true" />
          </a>
          <a href="#top" className="transition-colors hover:text-foreground">
            Back to top
          </a>
        </div>
      </div>
    </footer>
  );
}
