import type { Hono } from "hono";
import { intParam, json } from "../lib/http";
import { boundedBody, problem } from "../lib/protocol";
import { mergePatchTarget } from "../lib/merge-patch";
import { applyJsonPatch, jsonPatchMediaType, PatchError } from "../lib/json-patch";
import { parseStructuredField, serializeStructuredField } from "../lib/structured-fields";

export function registerStandardsExtraRoutes(app: Hono): void {
  app.patch("/patch/json", async (c) => {
    const headers = { "accept-patch": jsonPatchMediaType };
    if (c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase() !== jsonPatchMediaType)
      return problem("Use application/json-patch+json.", 415, headers);
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    let patch: unknown;
    try {
      patch = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    } catch {
      return problem("Expected valid UTF-8 JSON.", 400, headers);
    }
    try {
      return json(applyJsonPatch(mergePatchTarget(), patch), 200, headers);
    } catch (error) {
      if (error instanceof PatchError) return problem(error.message, error.status, headers);
      throw error;
    }
  });
  app.post("/structured-fields/parse", async (c) => {
    const kind = c.req.query("kind") ?? "dictionary";
    if (kind !== "item" && kind !== "list" && kind !== "dictionary")
      return problem("Use kind=item, list or dictionary.", 400);
    if (c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase() !== "text/plain")
      return problem("Send the field value as text/plain.", 415);
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    if (bytes.length > 8192) return problem("Field exceeds 8192 bytes.", 413);
    try {
      const value = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
      return json({ kind, parsed: parseStructuredField(kind, value) });
    } catch {
      return problem("Invalid RFC 9651 field value.", 400);
    }
  });
  app.post("/structured-fields/serialize", async (c) => {
    const kind = c.req.query("kind") ?? "dictionary";
    if (kind !== "item" && kind !== "list" && kind !== "dictionary")
      return problem("Use kind=item, list or dictionary.", 400);
    if (c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json")
      return problem("Send typed JSON.", 415);
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    if (bytes.length > 65536) return problem("Typed JSON exceeds 64 KiB.", 413);
    try {
      const value: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
      return new Response(serializeStructuredField(kind, value), {
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    } catch {
      return problem("Invalid or oversized typed Structured Field.", 400);
    }
  });
  app.get("/cache/immutable/:version", (c) => {
    const version = c.req.param("version");
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(version))
      return problem("Use a version of 1-64 ASCII letters, digits, hyphens or underscores.", 400);
    const age = intParam(c.req.query("max_age") ?? "86400", 31536000);
    if (age === null) return problem("max_age must be 0-31536000 seconds.", 400);
    return json({ version, fixture: "immutable-v1" }, 200, {
      "cache-control": "public, max-age=" + age + ", immutable",
    });
  });
  app.get("/cache/stale", (c) => {
    const age = intParam(c.req.query("max_age") ?? "60", 86400);
    const swr = intParam(c.req.query("swr") ?? "30", 86400);
    const sie = intParam(c.req.query("sie") ?? "300", 86400);
    if (age === null || swr === null || sie === null)
      return problem("Use integer lifetimes of 0-86400 seconds.", 400);
    return json({ maxAge: age, staleWhileRevalidate: swr, staleIfError: sie }, 200, {
      "cache-control":
        "public, max-age=" + age + ", stale-while-revalidate=" + swr + ", stale-if-error=" + sie,
    });
  });
  app.get("/client-hints", (c) => {
    const raw = c.req.header("sec-ch-ua-mobile");
    const mobile = raw === "?1" ? true : raw === "?0" ? false : null;
    return json({ mobile, representation: mobile === true ? "compact" : "standard" }, 200, {
      vary: "Sec-CH-UA-Mobile",
      ...(new URL(c.req.url).protocol === "https:" ? { "accept-ch": "Sec-CH-UA-Mobile" } : {}),
    });
  });
}
