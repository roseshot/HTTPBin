import type { Hono } from "hono";
import { encoder, json } from "../lib/http";
import { boundedBody, problem } from "../lib/protocol";
import { fromBase64 } from "../lib/bhttp";
import {
  parseStrictJson,
  canonicalJson,
  base64url,
  unbase64url,
  base32,
  unbase32,
  encodeCbor,
  decodeCbor,
  expandTemplate,
} from "../lib/data-codecs";

const utf8 = (bytes: Uint8Array) =>
  new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
const header = base64url(encoder.encode('{"alg":"HS256","kid":"httpbin-jws-demo"}'));
// Public fixture key, 33 octets; never use for authentication.
const key = () =>
  crypto.subtle.importKey(
    "raw",
    encoder.encode("httpbin-public-jws-test-key-00000"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
export function registerDataCodecRoutes(app: Hono): void {
  for (const path of ["/cbor/encode", "/json/canonicalize", "/uri-template/expand"])
    app.post(path, async (c) => {
      if (c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json")
        return problem("Use application/json.", 415);
      const bytes = await boundedBody(c.req.raw);
      if (bytes instanceof Response) return bytes;
      try {
        const value = parseStrictJson(utf8(bytes));
        if (path === "/cbor/encode")
          return new Response(encodeCbor(value), {
            headers: { "content-type": "application/cbor", "cache-control": "no-store" },
          });
        if (path === "/uri-template/expand") return json({ expanded: expandTemplate(value) });
        return new Response(canonicalJson(value), {
          headers: { "content-type": "application/json", "cache-control": "no-store" },
        });
      } catch {
        return problem("Invalid or unsupported JSON input.", 400);
      }
    });
  app.post("/cbor/decode", async (c) => {
    const type = c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase();
    if (type !== "application/cbor" && type !== "text/plain")
      return problem("Send application/cbor bytes or canonical base64 text.", 415);
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    try {
      return json(decodeCbor(type === "text/plain" ? fromBase64(utf8(bytes)) : bytes));
    } catch {
      return problem("Invalid or unsupported CBOR.", 400);
    }
  });
  app.post("/jws/sign", async (c) => {
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    if (bytes.length > 512 * 1024) return problem("Payload exceeds 512 KiB.", 413);
    const input = header + "." + base64url(bytes);
    const signature = base64url(
      new Uint8Array(await crypto.subtle.sign("HMAC", await key(), encoder.encode(input))),
    );
    return new Response(input + "." + signature, {
      headers: { "content-type": "application/jose", "cache-control": "no-store" },
    });
  });
  app.post("/jws/verify", async (c) => {
    const type = c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase();
    if (type !== "application/jose" && type !== "text/plain")
      return problem("Use application/jose or text/plain.", 415);
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    try {
      const parts = utf8(bytes).split(".");
      if (parts.length !== 3 || parts[0] !== header) throw Error("Unsupported protected header");
      const payload = unbase64url(parts[1]!),
        signature = unbase64url(parts[2]!);
      if (signature.length !== 32 || payload.length > 512 * 1024)
        throw Error("Invalid signature or payload length");
      if (
        !(await crypto.subtle.verify(
          "HMAC",
          await key(),
          signature,
          encoder.encode(parts[0] + "." + parts[1]),
        ))
      )
        return problem("Signature mismatch.", 422);
      return json({
        verified: true,
        algorithm: "HS256",
        authenticated: false,
        payloadBase64url: parts[1],
      });
    } catch {
      return problem("Invalid or unsupported compact JWS.", 400);
    }
  });
  for (const coding of ["base32", "base64url"] as const)
    app.post("/encoding/" + coding, async (c) => {
      const mode = c.req.query("mode") ?? "encode";
      if (mode !== "encode" && mode !== "decode") return problem("Use mode=encode or decode.", 400);
      const bytes = await boundedBody(c.req.raw);
      if (bytes instanceof Response) return bytes;
      if (mode === "encode" && bytes.length > 512 * 1024)
        return problem("Input exceeds 512 KiB.", 413);
      try {
        return mode === "encode"
          ? new Response(coding === "base32" ? base32(bytes) : base64url(bytes), {
              headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
            })
          : new Response(coding === "base32" ? unbase32(utf8(bytes)) : unbase64url(utf8(bytes)), {
              headers: { "content-type": "application/octet-stream", "cache-control": "no-store" },
            });
      } catch {
        return problem("Invalid or noncanonical encoding.", 400);
      }
    });
}
