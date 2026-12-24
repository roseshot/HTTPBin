import { describe, expect, test } from "bun:test";
import app from "./index";
import { parseForwarded, parseLinkField, negotiateLanguage } from "./lib/field-parsers";

describe("RFC 7239 Forwarded syntax", () => {
  test("parses multiple hops, quoted IPv6, escapes and extension parameters without trust", async () => {
    const field = 'For="[2001:db8::1]:443";proto=https;ext="a,b;c", for=_hidden;by=unknown';
    const expected: Record<string, string>[] = [
      { for: "[2001:db8::1]:443", proto: "https", ext: "a,b;c" },
      { for: "_hidden", by: "unknown" },
    ];
    expect(parseForwarded(field)).toEqual(expected);
    expect(parseForwarded('for="a\\"b"')).toEqual([{ for: 'a"b' }]);
    const response = await app.request("/headers/forwarded", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: field,
    });
    expect(await response.json()).toEqual({ elements: expected, trusted: false });
  });
  test("rejects duplicate names, invalid escapes and oversized fields", async () => {
    for (const field of ["for=a;For=b", 'for="bad', 'for="bad\\', "for=a,", "for =a"])
      expect(() => parseForwarded(field)).toThrow();
    expect(
      (
        await app.request("/headers/forwarded", {
          method: "POST",
          headers: { "content-type": "text/plain" },
          body: "x".repeat(8193),
        })
      ).status,
    ).toBe(413);
  });
});
describe("RFC 8288 Link field inspection", () => {
  test("preserves URI commas, quoted parameters, repeats and first rel", async () => {
    const field =
      '</a,b>; rel="next alternate"; title="one,two"; hreflang=en; hreflang=fr; rel=ignored, <https://example.test/x>; rel=prev';
    const links = parseLinkField(field);
    expect(links[0]?.target).toBe("/a,b");
    expect(links[0]?.relations).toEqual(["next", "alternate"]);
    expect(links[0]?.parameters.filter((p) => p.name === "hreflang").map((p) => p.value)).toEqual([
      "en",
      "fr",
    ]);
    expect(links[1]?.relations).toEqual(["prev"]);
    const response = await app.request("/headers/link", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: field,
    });
    expect(await response.json()).toEqual({ links });
  });
  test("rejects malformed field syntax", () => {
    for (const field of ["</x", '</x>; rel="bad', "</x>,", "</a b>"])
      expect(() => parseLinkField(field)).toThrow();
  });
});
describe("RFC 9110 and 4647 language negotiation", () => {
  test("honors specificity, quality, exclusions and stable fallback", () => {
    expect(negotiateLanguage(null)).toBe("en");
    expect(negotiateLanguage("zh;q=0.9, en;q=0.8")).toBe("zh-CN");
    expect(negotiateLanguage("en;q=0, en-GB;q=0.8, *;q=0.1")).toBe("en-GB");
    expect(negotiateLanguage("en;q=1, en-GB;q=0")).toBe("en");
    expect(negotiateLanguage("en;q=0, *;q=0.5")).toBe("zh-CN");
    expect(negotiateLanguage("*;q=0")).toBeNull();
    expect(() => negotiateLanguage("en;q=1.1")).toThrow();
  });
  test("returns language and Vary, including no match and HEAD", async () => {
    const r = await app.request("/negotiate/language", { headers: { "accept-language": "ja" } });
    expect(r.headers.get("content-language")).toBe("ja");
    expect(r.headers.get("vary")).toBe("Accept-Language");
    expect(await r.json()).toEqual({ language: "ja", greeting: "こんにちは" });
    const rejected = await app.request("/negotiate/language", {
      headers: { "accept-language": "es" },
    });
    expect(rejected.status).toBe(406);
    expect(rejected.headers.get("vary")).toBe("Accept-Language");
    const head = await app.request("/negotiate/language", {
      method: "HEAD",
      headers: { "accept-language": "fr" },
    });
    expect(head.headers.get("content-language")).toBe("fr");
    expect(await head.text()).toBe("");
  });
});
describe("RFC 6585 conditional write fixture", () => {
  test("requires If-Match and strong comparison; never persists", async () => {
    const get = await app.request("/conditional/resource");
    const etag = get.headers.get("etag")!;
    expect(etag).toBe('"conditional-v1"');
    const put = (headers: Record<string, string> = {}) =>
      app.request("/conditional/resource", {
        method: "PUT",
        headers: { "content-type": "application/json", ...headers },
        body: '{"title":"Updated"}',
      });
    const required = await put();
    expect(required.status).toBe(428);
    expect(required.headers.get("cache-control")).toBe("no-store");
    expect((await put({ "if-match": "W/" + etag })).status).toBe(412);
    expect((await put({ "if-match": '"old"' })).status).toBe(412);
    expect((await put({ "if-match": etag, "if-none-match": "*" })).status).toBe(412);
    const accepted = await put({ "if-match": etag });
    expect(await accepted.json()).toEqual({
      accepted: true,
      persisted: false,
      proposed: { title: "Updated", version: 2 },
    });
    expect(accepted.headers.has("etag")).toBe(false);
    expect((await put({ "if-match": "*" })).status).toBe(200);
    expect(await (await app.request("/conditional/resource")).json()).toEqual({
      title: "HTTPBin",
      version: 1,
    });
    expect(
      (await app.request("/conditional/resource", { headers: { "if-none-match": etag } })).status,
    ).toBe(304);
    const allow = (await app.request("/conditional/resource", { method: "OPTIONS" })).headers.get(
      "allow",
    );
    expect(allow?.split(", ")).toContain("PUT");
  });
});
