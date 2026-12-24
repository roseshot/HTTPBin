import type { Hono } from "hono";
import { intParam, json, sleep } from "../lib/http";
import { boundedBody, problem } from "../lib/protocol";
import { base64, fromBase64 } from "../lib/bhttp";
import { CoseSignatureError, signCose, verifyCose } from "../lib/cose-fixtures";
import { decodeCborSequence, encodeCbor, parseStrictJson } from "../lib/data-codecs";
import {
  decryptJwe,
  encryptJwe,
  JweAuthenticationError,
  jwkThumbprint,
} from "../lib/jose-fixtures";

const utf8 = (bytes: Uint8Array) =>
  new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
export function registerJoseSequenceRoutes(app: Hono): void {
  app.post("/cose/sign", async (c) => {
    const format = c.req.query("format") ?? "binary";
    if (format !== "binary" && format !== "base64")
      return problem("Use format=binary or base64.", 400);
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    if (bytes.length > 512 * 1024) return problem("Payload exceeds 512 KiB.", 413);
    const signed = await signCose(bytes);
    return format === "base64"
      ? new Response(base64(signed), {
          headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
        })
      : new Response(signed, {
          headers: {
            "content-type": 'application/cose; cose-type="cose-sign1"',
            "cache-control": "no-store",
          },
        });
  });
  app.post("/cose/verify", async (c) => {
    const type = c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase();
    if (type !== "application/cose" && type !== "text/plain")
      return problem("Use application/cose or canonical base64 text.", 415);
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    try {
      const payload = await verifyCose(type === "text/plain" ? fromBase64(utf8(bytes)) : bytes);
      return json({
        verified: true,
        algorithm: "Ed25519",
        coseAlgorithm: -19,
        authenticated: false,
        payloadBase64: base64(payload),
      });
    } catch (error) {
      return error instanceof CoseSignatureError
        ? problem("COSE signature mismatch.", 422)
        : problem("Invalid or unsupported COSE Sign1 profile.", 400);
    }
  });
  app.post("/jwe/encrypt", async (c) => {
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    if (bytes.length > 512 * 1024) return problem("Payload exceeds 512 KiB.", 413);
    return new Response(await encryptJwe(bytes), {
      headers: { "content-type": "application/jose", "cache-control": "no-store" },
    });
  });
  app.post("/jwe/decrypt", async (c) => {
    const type = c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase();
    if (type !== "application/jose" && type !== "text/plain")
      return problem("Use application/jose or text/plain.", 415);
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    try {
      return new Response(await decryptJwe(utf8(bytes)), {
        headers: { "content-type": "application/octet-stream", "cache-control": "no-store" },
      });
    } catch (error) {
      return error instanceof JweAuthenticationError
        ? problem("JWE authentication tag mismatch.", 422)
        : problem("Invalid or unsupported compact JWE.", 400);
    }
  });
  for (const path of ["/jwk/thumbprint", "/jwk/thumbprint-uri"])
    app.post(path, async (c) => {
      if (c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json")
        return problem("Use application/json.", 415);
      const bytes = await boundedBody(c.req.raw);
      if (bytes instanceof Response) return bytes;
      if (bytes.length > 65536) return problem("JWK exceeds 64 KiB.", 413);
      try {
        const thumbprint = await jwkThumbprint(parseStrictJson(utf8(bytes)));
        return json(
          path === "/jwk/thumbprint-uri"
            ? {
                algorithm: "sha-256",
                uri: "urn:ietf:params:oauth:jwk-thumbprint:sha-256:" + thumbprint,
              }
            : { algorithm: "sha-256", thumbprint },
        );
      } catch {
        return problem(
          "Invalid or unsupported public JWK. Never send private or symmetric keys.",
          400,
        );
      }
    });
  app.on(["GET", "HEAD"], "/stream/cbor-seq/:n", (c) => {
    const count = intParam(c.req.param("n"), 100, 1),
      interval = intParam(c.req.query("interval") ?? "0", 1000);
    if (count === null || interval === null || (count - 1) * interval > 10000)
      return problem(
        "Use 1-100 records, 0-1000 ms interval, and at most 10 seconds total delay.",
        400,
      );
    const headers = { "content-type": "application/cbor-seq", "cache-control": "no-store" };
    if (c.req.method === "HEAD") return new Response(null, { headers });
    let index = 0,
      cancelled = false;
    const stream = new ReadableStream<Uint8Array>({
      async pull(controller) {
        if (index > 0 && interval > 0) await sleep(interval);
        if (cancelled) return;
        controller.enqueue(encodeCbor({ id: index++ }));
        if (index === count) controller.close();
      },
      cancel() {
        cancelled = true;
      },
    });
    return new Response(stream, { headers });
  });
  app.post("/cbor-seq/parse", async (c) => {
    const type = c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase();
    if (type !== "application/cbor-seq" && type !== "text/plain")
      return problem("Send application/cbor-seq bytes or canonical base64 text.", 415);
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    try {
      return json({
        records: decodeCborSequence(type === "text/plain" ? fromBase64(utf8(bytes)) : bytes),
      });
    } catch {
      return problem("Invalid or unsupported CBOR sequence (maximum 100 records).", 400);
    }
  });
}
