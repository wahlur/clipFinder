"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-24 text-center">
      <span className="flex size-10 items-center justify-center rounded-full bg-surface-2 text-muted">
        <AlertTriangle aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-2xl font-medium text-foreground">
        Something went wrong
      </h1>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted">
        ClipFinder hit an unexpected error while rendering this page. Your search
        has not been sent anywhere. Try again, or reload the page.
      </p>
      {error.digest ? (
        <p className="mt-3 font-mono text-[11px] text-muted">Reference: {error.digest}</p>
      ) : null}
      <button
        type="button"
        onClick={reset}
        className="cf-btn cf-btn-primary mt-6 h-11 px-5 text-sm"
      >
        <RotateCcw aria-hidden="true" />
        Try again
      </button>
    </div>
  );
}
