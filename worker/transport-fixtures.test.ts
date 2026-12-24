import { describe, expect, test } from "bun:test";
import app from "./index";
import { bhttpFixture, decodeBhttp, base64 } from "./lib/bhttp";
import { parseStructuredField, serializeStructuredField } from "./lib/structured-fields";

describe("Transport response field fixtures", () => {
  test("encodes synthetic CNAME chains and escaped aliases", async () => {
    const r = await app.request("/proxy/alias?scenario=escaped");
    expect(r.headers.get("proxy-status")).toBe(
      'HTTPBinFixture; next-hop="192.0.2.1"; next-hop-aliases="comma%2Cname.example.test,dot%5C.label.example.test,backslash%5C%5Cname.example.test"',
    );
    expect((await app.request("/proxy/alias?scenario=none")).headers.get("proxy-status")).toContain(
      'next-hop-aliases=""',
    );
    expect((await app.request("/proxy/alias?scenario=bad")).status).toBe(400);
  });
  test("returns 425 only for the explicit Early-Data indication", async () => {
    const r = await app.request("/early-data", { headers: { "early-data": "1" } });
    expect(r.status).toBe(425);
    expect(r.headers.get("cache-control")).toBe("no-store");
    expect(((await r.json()) as { title: string }).title).toBe("Too Early");
    expect((await app.request("/early-data")).status).toBe(200);
    expect((await app.request("/early-data", { headers: { "early-data": "0" } })).status).toBe(400);
    expect(
      (await app.request("/early-data", { method: "HEAD", headers: { "early-data": "1" } })).status,
    ).toBe(425);
  });
  test("limits Alt-Svc to same-origin port and zero lifetime", async () => {
    expect((await app.request("https://example.test:8443/alt-svc")).headers.get("alt-svc")).toBe(
      'h3=":8443"; ma=0',
    );
    expect(
      (await app.request("https://example.test/alt-svc?mode=clear")).headers.get("alt-svc"),
    ).toBe("clear");
    expect((await app.request("http://example.test/alt-svc")).status).toBe(400);
  });
});
describe("Structured Field serialization", () => {
  test("round trips all bare types and inner lists", () => {
    const input =
      'a=42, d=-1.25, s="a\\"b", t=foo/bar, b=:aGk=:, active, date=@1700000000, display=%"caf%c3%a9", x=(1 "two";p);q=?0';
    const value = parseStructuredField("dictionary", input);
    expect(serializeStructuredField("dictionary", value)).toBe(input);
    for (const [kind, field] of [
      ["item", "1.0;x"],
      ["list", "(), ?0, token"],
    ] as const) {
      const parsed = parseStructuredField(kind, field);
      expect(parseStructuredField(kind, serializeStructuredField(kind, parsed))).toEqual(parsed);
    }
    expect(serializeStructuredField("dictionary", {})).toBe("");
  });
  test("rejects invalid typed input and returns a usable text response", async () => {
    for (const value of [
      { type: "decimal", value: 1.2345 },
      { type: "integer", value: 1.1 },
      { type: "token", value: "a b" },
      { type: "bytes", value: "aGk" },
      { type: "string", value: "\n" },
    ])
      expect(() => serializeStructuredField("item", { value, params: {} })).toThrow();
    const response = await app.request("/structured-fields/serialize?kind=item", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ value: { type: "boolean", value: true }, params: {} }),
    });
    expect(response.headers.get("content-type")).toStartWith("text/plain");
    expect(await response.text()).toBe("?1");
  });
});
describe("Indeterminate-length Binary HTTP", () => {
  test("round trips both framing modes with independent wire fixtures", async () => {
    const req = bhttpFixture("request", true);
    expect(base64(req)).toBe("AgNHRVQFaHR0cHMMZXhhbXBsZS50ZXN0BC9nZXQAAAA=");
    expect(decodeBhttp(req)).toEqual(decodeBhttp(bhttpFixture("request")));
    const res = bhttpFixture("response", true);
    expect(res[0]).toBe(3);
    expect(decodeBhttp(res)).toEqual(decodeBhttp(bhttpFixture("response")));
    const r = await app.request("/bhttp/encode?kind=response&framing=indeterminate");
    expect(new Uint8Array(await r.arrayBuffer())).toEqual(res);
  });
  test("handles chunk concatenation, trailers and malformed terminators", () => {
    // Response 200, no fields, two chunks ("a", "bc"), trailer x:y, padding.
    const bytes = Uint8Array.of(3, 0x40, 0xc8, 0, 1, 97, 2, 98, 99, 0, 1, 120, 1, 121, 0, 0);
    const decoded = decodeBhttp(bytes);
    expect(decoded.contentBase64).toBe("YWJj");
    expect(decoded.trailers).toEqual([["x", "y"]]);
    expect(decoded.padding).toBe(1);
    expect(() => decodeBhttp(bytes.slice(0, 9))).toThrow();
    expect(() => decodeBhttp(bytes.slice(0, 14))).toThrow();
  });
});
