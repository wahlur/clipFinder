import { ExternalLink } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t-2 border-foreground bg-surface">
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="cf-label flex items-center gap-2 text-accent">
              <span className="size-1.5 bg-accent-fill" aria-hidden="true" />
              ClipFinder / Twitch clip index
            </p>
            <p className="mt-4 font-display text-5xl uppercase leading-[0.86] tracking-[0.01em] text-foreground sm:text-7xl">
              Find the cut.
            </p>
            <p className="mt-4 max-w-md text-xs leading-5 text-muted">
              Search across channels, cut the moments worth keeping, and copy clean
              standard Twitch URLs for your preferred batch downloader. ClipFinder
              organizes links; it does not download video files.
            </p>
          </div>

          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between lg:flex-col lg:items-end">
            <span
              aria-hidden="true"
              className="cf-barcode text-accent-fill"
            />
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted">
              <a
                href="https://dev.twitch.tv/docs/api/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-accent"
              >
                Twitch API docs
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
              <a
                href="https://www.twitch.tv/p/en/legal/developer-agreement/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-accent"
              >
                Developer agreement
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
              <a href="#top" className="transition-colors hover:text-accent">
                Back to top
              </a>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-muted">
          <span>No download. URLs only.</span>
          <span>Desk 01 / Build 2026</span>
        </div>
      </div>
    </footer>
  );
}
