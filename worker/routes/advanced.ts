import type { Hono } from "hono";
import { encoder, json } from "../lib/http";
import { boundedBody, digestBytes, digestField, problem } from "../lib/protocol";
import { bhttpFixture, decodeBhttp, fromBase64 } from "../lib/bhttp";
import { dictionary, dictionaryContent, dictionaryHash, dczFrame, signatureInput, signatureBase, signFixture, verifyFixture, verifyConcealedFixture } from "../lib/advanced-fixtures";

function codingQuality(value: string | undefined, coding: string): number {
  const entries = (value ?? "").split(",").map(part => part.trim().toLowerCase().split(";"));
  const quality = (entry: string[] | undefined) => {
    if (!entry) return undefined;
    const params = entry.slice(1).map(part => part.trim());
    if (!params.length) return 1;
    if (params.length !== 1 || !/^q=(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.test(params[0]!)) return 0;
    return Number(params[0]!.slice(2));
  };
  const exact = quality(entries.find(entry => entry[0]?.trim() === coding));
  if (exact !== undefined) return exact;
  // Dictionary codings require explicit advertisement.
  return coding === "identity" ? (quality(entries.find(entry => entry[0]?.trim() === "*")) === 0 ? 0 : 1) : 0;
}

export function registerAdvancedRoutes(app: Hono): void {
  app.post("/signature/sign", async c => {
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    const digest = digestField("sha-256", await digestBytes(bytes,"sha-256"));
    return json({ target: "/signature/verify", method: "POST", publicTestKey: "httpbin-public-test-key",
      headers: { "Content-Digest": digest, "Signature-Input": signatureInput, Signature: await signFixture(digest) },
      signatureBase: signatureBase(digest), authenticated: false });
  });
  app.post("/signature/verify", async c => {
    if (c.req.header("signature-input") !== signatureInput || !c.req.header("signature") || !c.req.header("content-digest")) return problem("Use the fixed HTTPBin signature profile and all three fields.",400);
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    const digest = digestField("sha-256",await digestBytes(bytes,"sha-256"));
    if (digest !== c.req.header("content-digest") || !await verifyFixture(digest,c.req.header("signature")!)) return problem("Digest or signature mismatch.",422);
    return json({ verified: true, algorithm: "hmac-sha256", authenticated: false, bytes: bytes.length });
  });
  app.get("/bhttp/encode", c => {
    const kind = c.req.query("kind") ?? "request";
    if (kind !== "request" && kind !== "response") return problem("Use kind=request or response.",400);
    const framing = c.req.query("framing") ?? "known";
    if (framing !== "known" && framing !== "indeterminate") return problem("Use framing=known or indeterminate.",400);
    return new Response(bhttpFixture(kind,framing === "indeterminate"), { headers: { "content-type": "message/bhttp", "cache-control": "no-store" } });
  });
  app.post("/bhttp/decode", async c => {
    const type = c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase();
    if (type !== "message/bhttp" && type !== "text/plain") return problem("Send message/bhttp bytes or text/plain canonical base64.",415);
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    try { return json(decodeBhttp(type === "text/plain" ? fromBase64(new TextDecoder("utf-8",{fatal:true}).decode(bytes).trim()) : bytes)); }
    catch { return problem("Invalid or unsupported binary HTTP message.",400); }
  });
  app.get("/compression/dictionary", c => new Response(dictionary, { headers: {
    "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600, no-transform",
    ...(new URL(c.req.url).protocol === "https:" ? { "use-as-dictionary": 'match="/compression/dcz"' } : {}),
  } }));
  app.on(["GET","HEAD"],"/compression/dcz", c => {
    const enc = c.req.header("accept-encoding");
    const dcz = codingQuality(enc,"dcz"), identity = codingQuality(enc,"identity");
    const available = c.req.header("available-dictionary");
    const headers = new Headers({ "content-type": "text/plain; charset=utf-8", "cache-control": "no-store, no-transform", vary: "Accept-Encoding, Available-Dictionary" });
    if (new URL(c.req.url).protocol === "https:" && available === ":" + dictionaryHash + ":" && dcz > 0 && dcz >= identity) {
      const bytes = fromBase64(dczFrame);
      headers.set("content-encoding","dcz");
      headers.set("content-length",String(bytes.length));
      const init = { headers, encodeBody: "manual" as const };
      return new Response(c.req.method === "HEAD" ? null : bytes, init);
    }
    if (identity === 0) return problem("No supported acceptable coding or matching dictionary.",406,{vary:"Accept-Encoding, Available-Dictionary"});
    headers.set("content-length",String(encoder.encode(dictionaryContent).length));
    return new Response(c.req.method === "HEAD" ? null : dictionaryContent,{headers});
  });
  app.post("/auth/concealed", async c => {
    if (c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") return problem("Send the offline test vector as application/json.",415);
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    try {
      const value: unknown = JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
      if (!await verifyConcealedFixture(value)) return problem("Offline signature or verification mismatch.",422);
      return json({ verified: true, signatureScheme: "ed25519", tlsBound: false, authenticated: false });
    } catch { return problem("Invalid offline Concealed test vector.",400); }
  });
}
