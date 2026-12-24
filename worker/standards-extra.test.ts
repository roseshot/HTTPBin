import { describe, expect, test } from "bun:test";
import app from "./index";
import { applyJsonPatch } from "./lib/json-patch";
import { parseStructuredField } from "./lib/structured-fields";

describe("RFC 6902 and 6901", () => {
  test("executes all six operations in order and supports escaped pointers", () => {
    expect(
      applyJsonPatch({ a: [1, 2], obj: { "a/b~": 3 } }, [
        { op: "test", path: "/a/0", value: 1 },
        { op: "add", path: "/a/-", value: 4 },
        { op: "replace", path: "/obj/a~1b~0", value: 5 },
        { op: "copy", from: "/obj", path: "/copy" },
        { op: "move", from: "/a/0", path: "/a/2" },
        { op: "remove", path: "/obj/a~1b~0" },
      ]),
    ).toEqual({ a: [2, 4, 1], obj: {}, copy: { "a/b~": 5 } });
    expect(applyJsonPatch({ a: 1 }, [{ op: "replace", path: "", value: null }])).toBeNull();
    expect(
      applyJsonPatch({ a: 1, b: 2 }, [{ op: "test", path: "", value: { b: 2, a: 1 } }]),
    ).toEqual({ a: 1, b: 2 });
  });
  test("rejects invalid paths, failed tests, move cycles, and prototype traversal", () => {
    for (const patch of [
      [{ op: "remove", path: "/a/01" }],
      [{ op: "add", path: "/a/9", value: 0 }],
      [{ op: "test", path: "/a", value: [] }],
      [{ op: "move", from: "/a", path: "/a/0" }],
      [{ op: "add", path: "/constructor/prototype/polluted", value: true }],
      [{ op: "add", path: "/~2", value: 0 }],
    ])
      expect(() => applyJsonPatch({ a: [1] }, patch)).toThrow();
    const result = applyJsonPatch({}, [
      { op: "add", path: "/__proto__", value: { polluted: true } },
    ]);
    expect(Object.hasOwn(result as object, "__proto__")).toBe(true);
    expect(Object.prototype).not.toHaveProperty("polluted");
  });
  test("exposes stateless PATCH with media and status validation", async () => {
    const send = (patch: unknown, type = "application/json-patch+json") =>
      app.request("/patch/json", {
        method: "PATCH",
        headers: { "content-type": type },
        body: JSON.stringify(patch),
      });
    const success = await send([{ op: "replace", path: "/title", value: "Updated" }]);
    expect(success.status).toBe(200);
    expect(((await success.json()) as { title: string }).title).toBe("Updated");
    expect(((await (await send([])).json()) as { title: string }).title).toBe("HTTPBin");
    expect((await send([{ op: "test", path: "/title", value: "wrong" }])).status).toBe(409);
    expect((await send({})).status).toBe(400);
    expect((await send([], "application/json")).status).toBe(415);
    const options = await app.request("/patch/json", { method: "OPTIONS" });
    expect(options.headers.get("accept-patch")).toBe("application/json-patch+json");
    expect(options.headers.get("allow")).toBe("OPTIONS, PATCH");
  });
});
describe("RFC 9651 parse-only fixture", () => {
  test("parses all bare types, parameters, inner lists and duplicate overwrites", () => {
    const parsed = parseStructuredField(
      "dictionary",
      'a=42, d=-1.250, s="a\\"b", t=foo/bar, b=:aGk=:, active, date=@1700000000, display=%"caf%c3%a9", x=(1 "two";p);q=?0, a=7',
    );
    expect(parsed).toEqual({
      a: { value: { type: "integer", value: 7 }, params: {} },
      d: { value: { type: "decimal", value: -1.25 }, params: {} },
      s: { value: { type: "string", value: 'a"b' }, params: {} },
      t: { value: { type: "token", value: "foo/bar" }, params: {} },
      b: { value: { type: "bytes", value: "aGk=" }, params: {} },
      active: { value: { type: "boolean", value: true }, params: {} },
      date: { value: { type: "date", value: 1700000000 }, params: {} },
      display: { value: { type: "display-string", value: "café" }, params: {} },
      x: {
        items: [
          { value: { type: "integer", value: 1 }, params: {} },
          {
            value: { type: "string", value: "two" },
            params: { p: { type: "boolean", value: true } },
          },
        ],
        params: { q: { type: "boolean", value: false } },
      },
    });
    expect(parseStructuredField("list", "(), ?0, 2")).toHaveLength(3);
    expect(parseStructuredField("item", "token;x=1;x=2")).toEqual({
      value: { type: "token", value: "token" },
      params: { x: { type: "integer", value: 2 } },
    });
  });
  test("rejects malformed or out-of-range values", () => {
    for (const value of [
      "a=1,",
      "a=?2",
      "a=1000000000000000",
      "a=1.1234",
      'a=%"%FF"',
      'a=%"%ff"',
      "a=(1\t2)",
      "a=@1.5",
      'a="bad\\x"',
      "A=1",
    ])
      expect(() => parseStructuredField("dictionary", value)).toThrow();
  });
  test("validates HTTP body, kind and limit", async () => {
    const send = (body: string, kind = "dictionary") =>
      app.request("/structured-fields/parse?kind=" + kind, {
        method: "POST",
        headers: { "content-type": "text/plain" },
        body,
      });
    expect((await send("a=1")).status).toBe(200);
    expect((await send("a=1", "bad")).status).toBe(400);
    expect((await send("a".repeat(8193))).status).toBe(413);
  });
});
describe("Caching extensions and client hints", () => {
  test("emits stable immutable content and validates lifetimes", async () => {
    const path = "/cache/immutable/v1?max_age=300";
    const first = await app.request(path);
    expect(first.headers.get("cache-control")).toBe("public, max-age=300, immutable");
    expect(await first.text()).toBe(
      await (await app.request(path, { headers: { authorization: "Bearer demo" } })).text(),
    );
    expect((await app.request(path, { method: "HEAD" })).headers.get("cache-control")).toBe(
      "public, max-age=300, immutable",
    );
    expect((await app.request("/cache/immutable/v1?max_age=-1")).status).toBe(400);
    expect(
      (await app.request("/cache/stale?max_age=10&swr=20&sie=30")).headers.get("cache-control"),
    ).toBe("public, max-age=10, stale-while-revalidate=20, stale-if-error=30");
    expect((await app.request("/cache/stale?sie=86401")).status).toBe(400);
  });
  test("advertises one low-entropy hint only on HTTPS and varies representation", async () => {
    const response = await app.request("https://example.test/client-hints", {
      headers: { "sec-ch-ua-mobile": "?1" },
    });
    expect(response.headers.get("accept-ch")).toBe("Sec-CH-UA-Mobile");
    expect(response.headers.get("vary")).toBe("Sec-CH-UA-Mobile");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ mobile: true, representation: "compact" });
    expect((await app.request("http://example.test/client-hints")).headers.has("accept-ch")).toBe(
      false,
    );
  });
  test("documents new patch media and response fields", async () => {
    const spec = (await (await app.request("/openapi.json")).json()) as {
      paths: Record<
        string,
        Record<
          string,
          {
            requestBody?: { content: Record<string, unknown> };
            responses: Record<string, { headers?: Record<string, unknown>; content?: unknown }>;
          }
        >
      >;
    };
    expect(
      spec.paths["/patch/json"]?.patch?.requestBody?.content["application/json-patch+json"],
    ).toBeDefined();
    expect(
      spec.paths["/patch/json"]?.options?.responses["204"]?.headers?.["Accept-Patch"],
    ).toBeDefined();
    expect(spec.paths["/client-hints"]?.head?.responses["200"]?.content).toBeUndefined();
  });
});
