import "server-only";

export const MAX_REQUEST_BODY_BYTES = 16 * 1024;

export type BodyReadResult =
  | { ok: true; value: unknown }
  | {
      ok: false;
      status: 400 | 413;
      code: "invalid_json" | "payload_too_large";
      message: string;
    };

function parseContentLength(raw: string | null): number | null {
  if (raw === null) return null;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;

  const value = Number(trimmed);
  return Number.isSafeInteger(value) ? value : null;
}

function payloadTooLarge(): BodyReadResult {
  return {
    ok: false,
    status: 413,
    code: "payload_too_large",
    message: "The search payload is too large.",
  };
}

function invalidJson(): BodyReadResult {
  return {
    ok: false,
    status: 400,
    code: "invalid_json",
    message: "Send a valid JSON search payload.",
  };
}

/**
 * Reads and parses a JSON request body while enforcing a hard byte limit.
 *
 * `Content-Length` is only used as a fast pre-check. The actual limit is
 * enforced by counting bytes as they arrive, so chunked requests, missing
 * headers, and misleading lengths cannot bypass it. The reader is cancelled as
 * soon as the limit is crossed.
 */
export async function readBoundedJson(
  request: Request,
  maxBytes = MAX_REQUEST_BODY_BYTES,
): Promise<BodyReadResult> {
  const declared = parseContentLength(request.headers.get("content-length"));
  if (declared !== null && declared > maxBytes) return payloadTooLarge();

  if (!request.body) return invalidJson();

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;

      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return payloadTooLarge();
      }

      chunks.push(value);
    }
  } catch {
    await reader.cancel().catch(() => undefined);
    return invalidJson();
  }

  if (total === 0) return invalidJson();

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return invalidJson();
  }

  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return invalidJson();
  }
}
