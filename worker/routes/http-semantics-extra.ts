import type { Hono } from "hono";
import { json } from "../lib/http";
import { boundedBody, problem } from "../lib/protocol";
import { parseStrictJson, object } from "../lib/data-codecs";
import { preconditionStatus } from "../lib/semantics";
import { parseForwarded, parseLinkField, negotiateLanguage, languages } from "../lib/field-parsers";

const etag = '"conditional-v1"';
const fixture = { title: "HTTPBin", version: 1 };
const greetings = {
  en: "Hello",
  "en-GB": "Hello",
  "zh-CN": "你好",
  "zh-TW": "你好",
  ja: "こんにちは",
  fr: "Bonjour",
  de: "Hallo",
};

export function registerHttpSemanticsExtra(app: Hono): void {
  for (const path of ["/headers/forwarded", "/headers/link"])
    app.post(path, async (c) => {
      if (c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase() !== "text/plain")
        return problem("Send the field value as text/plain.", 415);
      const bytes = await boundedBody(c.req.raw);
      if (bytes instanceof Response) return bytes;
      if (bytes.length > 8192) return problem("Field exceeds 8192 bytes.", 413);
      try {
        const value = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
        return path === "/headers/forwarded"
          ? json({ elements: parseForwarded(value), trusted: false })
          : json({ links: parseLinkField(value) });
      } catch {
        return problem("Invalid or unsupported ASCII field syntax.", 400);
      }
    });
  app.get("/negotiate/language", (c) => {
    const headers = { vary: "Accept-Language" };
    let language;
    try {
      language = negotiateLanguage(c.req.raw.headers.get("accept-language"));
    } catch {
      return problem("Invalid Accept-Language field.", 400, headers);
    }
    if (!language)
      return problem(
        "No acceptable fixture language. Available: " + languages.join(", "),
        406,
        headers,
      );
    return json({ language, greeting: greetings[language] }, 200, {
      ...headers,
      "content-language": language,
    });
  });
  app.get("/conditional/resource", (c) => {
    const headers = { etag, "cache-control": "no-store" };
    const status = preconditionStatus(c.req.raw, etag);
    return status === null ? json(fixture, 200, headers) : new Response(null, { status, headers });
  });
  app.put("/conditional/resource", async (c) => {
    const headers = { "cache-control": "no-store" };
    if (c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json")
      return problem("Use application/json.", 415, headers);
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    if (bytes.length > 65536) return problem("JSON exceeds 64 KiB.", 413, headers);
    let title: string;
    try {
      const input = object(
        parseStrictJson(new TextDecoder("utf-8", { fatal: true }).decode(bytes)),
      );
      if (typeof input.title !== "string" || !input.title.length || input.title.length > 256)
        throw Error("Invalid title");
      title = input.title;
    } catch {
      return problem("Provide a title string of 1-256 UTF-16 code units.", 400, headers);
    }
    if (!c.req.raw.headers.has("if-match"))
      return problem(
        "This fixture requires If-Match. GET the resource to obtain its ETag.",
        428,
        headers,
      );
    if (preconditionStatus(c.req.raw, etag) !== null)
      return problem("The supplied precondition does not match the fixture.", 412, headers);
    // No durable write; no ETag for the transformed response.
    return json(
      { accepted: true, persisted: false, proposed: { title, version: 2 } },
      200,
      headers,
    );
  });
}
