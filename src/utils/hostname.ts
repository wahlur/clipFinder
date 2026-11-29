/**
 * Normalizes a host header or URL hostname to a lowercase DNS name.
 *
 * Returns `null` for values that cannot be used as a Twitch embed parent:
 * credentials, ports are stripped, IPv6 literals are rejected except for
 * loopback, and hostnames must look like real DNS names. `localhost` is kept
 * so local development and local production checks work over HTTP.
 */
export function normalizeHostname(raw: string | null | undefined): string | null {
  if (!raw) return null;

  let value = raw.trim().toLowerCase();
  if (!value) return null;

  // Bracketed IPv6 literal, for example "[::1]:3000".
  if (value.startsWith("[")) {
    const end = value.indexOf("]");
    if (end === -1) return null;
    const inner = value.slice(1, end);
    return inner === "::1" ? "localhost" : null;
  }

  // Strip a single port. More than one colon means an unbracketed IPv6
  // literal, which Twitch's parent parameter cannot use.
  const firstColon = value.indexOf(":");
  if (firstColon !== -1) {
    if (value.indexOf(":", firstColon + 1) !== -1) return null;
    value = value.slice(0, firstColon);
  }

  // Accept the fully-qualified trailing-dot form but normalize it away.
  if (value.endsWith(".")) value = value.slice(0, -1);
  if (!value) return null;

  if (value === "localhost") return value;
  if (value.length > 253) return null;

  // DNS labels: alphanumeric edges, hyphens inside, at least one dot.
  if (
    !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(
      value,
    )
  ) {
    return null;
  }

  return value;
}
