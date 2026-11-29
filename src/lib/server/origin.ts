import "server-only";

import { normalizeHostname } from "@/utils/hostname";

export type OriginError = "origin_not_configured" | "origin_invalid";

export interface OriginEnv {
  [key: string]: string | undefined;
  CLIPFINDER_PUBLIC_ORIGIN?: string;
  VERCEL_ENV?: string;
  VERCEL_URL?: string;
  NODE_ENV?: string;
}

export interface OriginResolution {
  parentHost: string | null;
  error: OriginError | null;
  source: "configured" | "vercel-preview" | "development" | "none";
}

interface ParsedOrigin {
  hostname: string;
  protocol: string;
}

function parseOrigin(value: string): ParsedOrigin | null {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }

  if (url.username || url.password) return null;

  const hostname = normalizeHostname(url.hostname);
  if (!hostname) return null;

  // Production origins must be HTTPS. HTTP is only accepted for localhost so
  // local production-mode checks and local development remain usable.
  if (url.protocol !== "https:" && !(url.protocol === "http:" && hostname === "localhost")) {
    return null;
  }

  return { hostname, protocol: url.protocol };
}

/**
 * Resolves the hostname used for Twitch's `parent` embed parameter.
 *
 * Production must configure `CLIPFINDER_PUBLIC_ORIGIN`. Vercel previews use the
 * platform-provided `VERCEL_URL` instead, so a production origin is never
 * applied to a preview deployment. Development falls back to the request URL
 * hostname and never trusts forwarded host headers.
 */
export function resolveEmbedParent(
  request: Request,
  env: OriginEnv = process.env,
): OriginResolution {
  if (env.VERCEL_ENV === "preview" && env.VERCEL_URL) {
    const parsed = parseOrigin(`https://${env.VERCEL_URL}`);
    if (!parsed) {
      return {
        parentHost: null,
        error: "origin_invalid",
        source: "vercel-preview",
      };
    }
    return {
      parentHost: parsed.hostname,
      error: null,
      source: "vercel-preview",
    };
  }

  const configured = env.CLIPFINDER_PUBLIC_ORIGIN?.trim();
  if (configured) {
    const parsed = parseOrigin(configured);
    if (!parsed) {
      return {
        parentHost: null,
        error: "origin_invalid",
        source: "configured",
      };
    }
    return {
      parentHost: parsed.hostname,
      error: null,
      source: "configured",
    };
  }

  if (env.NODE_ENV !== "production") {
    let hostname: string | null = null;
    try {
      hostname = normalizeHostname(new URL(request.url).hostname);
    } catch {
      hostname = null;
    }

    return {
      parentHost: hostname ?? "localhost",
      error: null,
      source: "development",
    };
  }

  return {
    parentHost: null,
    error: "origin_not_configured",
    source: "none",
  };
}
