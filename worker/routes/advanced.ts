import type { Hono } from "hono";
import { encoder, json } from "../lib/http";
import { boundedBody, digestBytes, digestField, problem } from "../lib/protocol";
import { bhttpFixture, decodeBhttp, encodeBhttp, fromBase64 } from "../lib/bhttp";
import {
  dictionary,
  dictionaryContent,
  dictionaryHash,
  dczFrame,
  dcbFrame,
  ed25519SignatureInput,
  ed25519PublicKey,
  ed25519Base,
  signEd25519,
  verifyEd25519,
  signatureInput,
  signatureBase,
  signFixture,
  verifyFixture,
  verifyConcealedFixture,
} from "../lib/advanced-fixtures";

function codingQuality(value: string | undefined, coding: string): number {
  const entries = (value ?? "").split(",").map((part) => part.trim().toLowerCase().split(";"));
  const quality = (entry: string[] | undefined) => {
    if (!entry) return undefined;
    const params = entry.slice(1).map((part) => part.trim());
    if (!params.length) return 1;
    if (params.length !== 1 || !/^q=(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.test(params[0]!)) return 0;
    return Number(params[0]!.slice(2));
  };
  const exact = quality(entries.find((entry) => entry[0]?.trim() === coding));
  if (exact !== undefined) return exact;
  // Dictionary codings require explicit advertisement.
  return coding === "identity"
    ? quality(entries.find((entry) => entry[0]?.trim() === "*")) === 0
      ? 0
      : 1
    : 0;
}

export function registerAdvancedRoutes(app: Hono): void {
  app.post("/signature/sign", async (c) => {
    const alg = c.req.query("alg") ?? "hmac-sha256";
    if (alg !== "hmac-sha256" && alg !== "ed25519")
      return problem("Use hmac-sha256 or ed25519.", 400);
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    const digest = digestField("sha-256", await digestBytes(bytes, "sha-256"));
    if (alg === "ed25519")
      return json({
        target: "/signature/verify",
        method: "POST",
        publicKey: ed25519PublicKey,
        headers: {
          "Content-Digest": digest,
          "Signature-Input": ed25519SignatureInput,
          Signature: await signEd25519(digest),
        },
        signatureBase: ed25519Base(digest),
        authenticated: false,
      });
    return json({
      target: "/signature/verify",
      method: "POST",
      publicTestKey: "httpbin-public-test-key",
      headers: {
        "Content-Digest": digest,
        "Signature-Input": signatureInput,
        Signature: await signFixture(digest),
      },
      signatureBase: signatureBase(digest),
      authenticated: false,
    });
  });
  app.post("/signature/verify", async (c) => {
    const profile = c.req.header("signature-input");
    if (
      (profile !== signatureInput && profile !== ed25519SignatureInput) ||
      !c.req.header("signature") ||
      !c.req.header("content-digest")
    )
      return problem("Use the fixed HTTPBin signature profile and all three fields.", 400);
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    const digest = digestField("sha-256", await digestBytes(bytes, "sha-256"));
    if (
      digest !== c.req.header("content-digest") ||
      !(await (profile === ed25519SignatureInput
        ? verifyEd25519(digest, c.req.header("signature")!)
        : verifyFixture(digest, c.req.header("signature")!)))
    )
      return problem("Digest or signature mismatch.", 422);
    return json({
      verified: true,
      algorithm: profile === ed25519SignatureInput ? "ed25519" : "hmac-sha256",
      authenticated: false,
      bytes: bytes.length,
    });
  });
  app.get("/bhttp/encode", (c) => {
    const kind = c.req.query("kind") ?? "request";
    if (kind !== "request" && kind !== "response")
      return problem("Use kind=request or response.", 400);
    const framing = c.req.query("framing") ?? "known";
    if (framing !== "known" && framing !== "indeterminate")
      return problem("Use framing=known or indeterminate.", 400);
    return new Response(bhttpFixture(kind, framing === "indeterminate"), {
      headers: { "content-type": "message/bhttp", "cache-control": "no-store" },
    });
  });
  app.post("/bhttp/encode", async (c) => {
    const framing = c.req.query("framing") ?? "known";
    if (framing !== "known" && framing !== "indeterminate")
      return problem("Use known or indeterminate framing.", 400);
    if (c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json")
      return problem("Use application/json.", 415);
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    try {
      const message: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
      return new Response(encodeBhttp(message, framing === "indeterminate"), {
        headers: { "content-type": "message/bhttp", "cache-control": "no-store" },
      });
    } catch {
      return problem("Invalid or oversized custom binary HTTP message.", 400);
    }
  });
  app.post("/bhttp/decode", async (c) => {
    const type = c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase();
    if (type !== "message/bhttp" && type !== "text/plain")
      return problem("Send message/bhttp bytes or text/plain canonical base64.", 415);
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    try {
      return json(
        decodeBhttp(
          type === "text/plain"
            ? fromBase64(new TextDecoder("utf-8", { fatal: true }).decode(bytes).trim())
            : bytes,
        ),
      );
    } catch {
      return problem("Invalid or unsupported binary HTTP message.", 400);
    }
  });
  app.get("/compression/dictionary", (c) => {
    const coding = c.req.query("coding") ?? "dcz";
    if (coding !== "dcz" && coding !== "dcb") return problem("Use dcz or dcb.", 400);
    return new Response(dictionary, {
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "public, max-age=3600, no-transform",
        ...(new URL(c.req.url).protocol === "https:"
          ? { "use-as-dictionary": 'match="/compression/' + coding + '"' }
          : {}),
      },
    });
  });
  app.on(["GET", "HEAD"], ["/compression/dcz", "/compression/dcb"], (c) => {
    const coding = new URL(c.req.url).pathname.endsWith("/dcb") ? "dcb" : "dcz";
    const enc = c.req.header("accept-encoding");
    const quality = codingQuality(enc, coding),
      identity = codingQuality(enc, "identity");
    const available = c.req.header("available-dictionary");
    const headers = new Headers({
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store, no-transform",
      vary: "Accept-Encoding, Available-Dictionary",
    });
    if (
      new URL(c.req.url).protocol === "https:" &&
      available === ":" + dictionaryHash + ":" &&
      quality > 0 &&
      quality >= identity
    ) {
      const bytes = fromBase64(coding === "dcb" ? dcbFrame : dczFrame);
      headers.set("content-encoding", coding);
      headers.set("content-length", String(bytes.length));
      const init = { headers, encodeBody: "manual" as const };
      return new Response(c.req.method === "HEAD" ? null : bytes, init);
    }
    if (identity === 0)
      return problem("No supported acceptable coding or matching dictionary.", 406, {
        vary: "Accept-Encoding, Available-Dictionary",
      });
    headers.set("content-length", String(encoder.encode(dictionaryContent).length));
    return new Response(c.req.method === "HEAD" ? null : dictionaryContent, { headers });
  });
  app.post("/auth/concealed", async (c) => {
    if (c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json")
      return problem("Send the offline test vector as application/json.", 415);
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    try {
      const value: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
      if (!(await verifyConcealedFixture(value)))
        return problem("Offline signature or verification mismatch.", 422);
      return json({
        verified: true,
        signatureScheme: "ed25519",
        tlsBound: false,
        authenticated: false,
      });
    } catch {
      return problem("Invalid offline Concealed test vector.", 400);
    }
  });
}
