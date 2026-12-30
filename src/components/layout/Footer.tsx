import { ExternalLink } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-sm">
            <p className="text-[15px] font-semibold text-foreground">ClipFinder</p>
            <p className="mt-2 text-[13px] leading-5 text-muted">
              Search clips across Twitch channels, select the moments worth keeping,
              and copy their standard URLs. ClipFinder organizes links; it does not
              download video files.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-muted">
            <a
              href="https://dev.twitch.tv/docs/api/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              Twitch API docs
              <ExternalLink aria-hidden="true" />
            </a>
            <a
              href="https://www.twitch.tv/p/en/legal/developer-agreement/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              Developer agreement
              <ExternalLink aria-hidden="true" />
            </a>
            <a href="#top" className="transition-colors hover:text-foreground">
              Back to top
            </a>
          </div>
        </div>

        <p className="mt-8 border-t border-border pt-4 text-xs text-muted">
          No download. URLs only.
        </p>
      </div>
    </footer>
  );
}
