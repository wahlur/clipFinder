import { describe, expect, it } from "vitest";
import { MAX_REQUEST_BODY_BYTES, readBoundedJson } from "./request-body";

function makeRequest(
  body: BodyInit | null,
  headers: Record<string, string> = { "content-type": "application/json" },
): Request {
  const init: RequestInit & { duplex?: "half" } = {
    method: "POST",
    headers,
    body,
  };

  if (body instanceof ReadableStream) {
    init.duplex = "half";
  }

  return new Request("http://localhost/api/clips", init);
}

function streamOf(...chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
}

describe("readBoundedJson", () => {
  it("parses a valid body below the limit", async () => {
    const result = await readBoundedJson(makeRequest('{"channels":["alpha"]}'));

    expect(result).toEqual({ ok: true, value: { channels: ["alpha"] } });
  });

  it("rejects an oversized body even without Content-Length", async () => {
    const result = await readBoundedJson(
      makeRequest("x".repeat(MAX_REQUEST_BODY_BYTES + 1)),
    );

    expect(result).toMatchObject({
      ok: false,
      status: 413,
      code: "payload_too_large",
    });
  });

  it("rejects an oversized body with a truthful Content-Length", async () => {
    const body = "x".repeat(MAX_REQUEST_BODY_BYTES + 1);
    const result = await readBoundedJson(
      makeRequest(body, {
        "content-type": "application/json",
        "content-length": String(body.length),
      }),
    );

    expect(result).toMatchObject({
      ok: false,
      status: 413,
      code: "payload_too_large",
    });
  });

  it("rejects an oversized streamed/chunked body", async () => {
    const chunk = "x".repeat(10 * 1024);
    const result = await readBoundedJson(
      makeRequest(streamOf(chunk, chunk, chunk)),
    );

    expect(result).toMatchObject({
      ok: false,
      status: 413,
      code: "payload_too_large",
    });
  });

  it("does not trust a misleading Content-Length", async () => {
    const result = await readBoundedJson(
      makeRequest("x".repeat(MAX_REQUEST_BODY_BYTES + 1), {
        "content-type": "application/json",
        "content-length": "10",
      }),
    );

    expect(result).toMatchObject({
      ok: false,
      status: 413,
      code: "payload_too_large",
    });
  });

  it("ignores malformed Content-Length values and enforces actual bytes", async () => {
    const valid = await readBoundedJson(
      makeRequest('{"channels":["alpha"]}', {
        "content-type": "application/json",
        "content-length": "not-a-number",
      }),
    );

    expect(valid.ok).toBe(true);

    const oversized = await readBoundedJson(
      makeRequest("x".repeat(MAX_REQUEST_BODY_BYTES + 1), {
        "content-type": "application/json",
        "content-length": "-1",
      }),
    );

    expect(oversized).toMatchObject({ ok: false, status: 413 });
  });

  it("cancels the reader as soon as the limit is crossed", async () => {
    let cancelled = false;
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          new TextEncoder().encode("x".repeat(MAX_REQUEST_BODY_BYTES + 1)),
        );
      },
      cancel() {
        cancelled = true;
      },
    });

    const result = await readBoundedJson(makeRequest(stream));

    expect(result).toMatchObject({ ok: false, status: 413 });
    expect(cancelled).toBe(true);
  });

  it("rejects invalid JSON and empty bodies", async () => {
    const malformed = await readBoundedJson(makeRequest("{not json"));
    expect(malformed).toMatchObject({
      ok: false,
      status: 400,
      code: "invalid_json",
    });

    const empty = await readBoundedJson(makeRequest(""));
    expect(empty).toMatchObject({
      ok: false,
      status: 400,
      code: "invalid_json",
    });

    const absent = await readBoundedJson(makeRequest(null));
    expect(absent).toMatchObject({
      ok: false,
      status: 400,
      code: "invalid_json",
    });
  });

  it("rejects invalid UTF-8", async () => {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array([0xff, 0xfe, 0xfd]));
        controller.close();
      },
    });

    const result = await readBoundedJson(makeRequest(stream));

    expect(result).toMatchObject({
      ok: false,
      status: 400,
      code: "invalid_json",
    });
  });
});
