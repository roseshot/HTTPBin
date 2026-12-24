import { describe, expect, test } from "bun:test";
import app from "./index";
import { digestBytes, digestField } from "./lib/protocol";
import { mergePatch } from "./lib/merge-patch";

describe("RFC 9530 digest negotiation", () => {
  test("chooses each digest independently and hashes the received bytes", async () => {
    const headers = {
      "want-content-digest": "sha-256=2, sha-512=10",
      "want-repr-digest": "sha-256=10",
    };
    const response = await app.request("/digest/negotiate", { headers });
    expect(response.status).toBe(200);
    const bytes = new Uint8Array(await response.arrayBuffer());
    expect(response.headers.get("content-digest")).toBe(
      digestField("sha-512", await digestBytes(bytes, "sha-512")),
    );
    expect(response.headers.get("repr-digest")).toBe(
      digestField("sha-256", await digestBytes(bytes, "sha-256")),
    );
    expect(response.headers.get("vary")).toBe("Want-Content-Digest, Want-Repr-Digest");
    const head = await app.request("/digest/negotiate", { method: "HEAD", headers });
    expect(await head.text()).toBe("");
    expect(head.headers.get("content-digest")).toBe(
      digestField("sha-512", await digestBytes(new Uint8Array(), "sha-512")),
    );
    expect(head.headers.get("repr-digest")).toBe(response.headers.get("repr-digest"));
  });
  test("omits unacceptable digests, uses deterministic ties, and rejects malformed weights", async () => {
    const omitted = await app.request("/digest/negotiate", {
      headers: { "want-content-digest": "sha-256=0, unknown=10" },
    });
    expect(omitted.status).toBe(200);
    expect(omitted.headers.has("content-digest")).toBe(false);
    expect(omitted.headers.has("repr-digest")).toBe(false);
    const tie = await app.request("/digest/negotiate", {
      headers: { "want-content-digest": "sha-512=5, sha-256=5" },
    });
    expect(tie.headers.get("content-digest")).toStartWith("sha-256=:");
    for (const value of [
      "sha-256=11",
      "sha-256=-1",
      "sha-256=1.0",
      "sha-256=1, sha-256=2",
      "sha-256=1,",
    ]) {
      expect(
        (await app.request("/digest/negotiate", { headers: { "want-content-digest": value } }))
          .status,
      ).toBe(400);
    }
  });
});

describe("RFC 9213, 9218 and 9264 fixtures", () => {
  test("emits independent cache lifetimes without request-specific body data", async () => {
    const path = "/cache/targeted?browser=10&shared=20&cdn=30";
    const response = await app.request(path);
    expect(response.headers.get("cache-control")).toBe("public, max-age=10, s-maxage=20");
    expect(response.headers.get("cdn-cache-control")).toBe("max-age=30");
    expect(await response.text()).toBe(
      await (await app.request(path, { headers: { authorization: "Bearer test" } })).text(),
    );
    expect((await app.request(path, { method: "HEAD" })).headers.get("cdn-cache-control")).toBe(
      "max-age=30",
    );
    expect((await app.request("/cache/targeted?cdn=86401")).status).toBe(400);
  });
  test("returns explicit Priority urgency and Boolean incremental fields", async () => {
    expect((await app.request("/priority")).headers.get("priority")).toBe("u=3, i=?0");
    const response = await app.request("/priority?u=0&i=1");
    expect(response.headers.get("priority")).toBe("u=0, i=?1");
    expect(await response.json()).toEqual({
      urgency: 0,
      incremental: true,
      schedulingControlledByRuntime: true,
    });
    expect((await app.request("/priority?u=8")).status).toBe(400);
    expect((await app.request("/priority?i=true")).status).toBe(400);
  });
  test("encodes equivalent Linkset JSON and text with bounded pagination", async () => {
    const response = await app.request("https://example.test/links/linkset?page=2");
    expect(response.headers.get("content-type")).toBe("application/linkset+json");
    expect(await response.json()).toEqual({
      linkset: [
        {
          anchor: "https://example.test/links/header?page=2",
          next: [{ href: "https://example.test/links/header?page=3" }],
          prev: [{ href: "https://example.test/links/header?page=1" }],
        },
      ],
    });
    const text = await app.request("https://example.test/links/linkset?page=1&format=text");
    expect(text.headers.get("content-type")).toBe("application/linkset");
    expect(await text.text()).toBe(
      '<https://example.test/links/header?page=2>; rel="next"; anchor="https://example.test/links/header?page=1"\n',
    );
    const last = await app.request("https://example.test/links/linkset?page=100&format=text");
    expect(await last.text()).not.toContain('rel="next"');
    expect((await app.request("/links/linkset?format=xml")).status).toBe(400);
  });
});

describe("RFC 7396 merge patch", () => {
  const patch = (body: string, contentType = "application/merge-patch+json") =>
    app.request("/patch/merge", {
      method: "PATCH",
      headers: { "content-type": contentType },
      body,
    });
  test("applies RFC example semantics without persisting changes", async () => {
    const response = await patch(
      '{"title":"Updated","author":{"active":null,"name":"Ada"},"tags":["new"],"obsolete":null}',
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      title: "Updated",
      author: { name: "Ada" },
      tags: ["new"],
    });
    expect(await (await patch("{}")).json()).toEqual({
      title: "HTTPBin",
      author: { name: "demo", active: true },
      tags: ["http", "test"],
      obsolete: true,
    });
    expect(await (await patch("[1,2]")).json()).toEqual([1, 2]);
    expect(await (await patch("null")).json()).toBeNull();
    expect(mergePatch({ a: "b" }, { a: { c: "d" } })).toEqual({ a: { c: "d" } });
  });
  test("rejects wrong types, malformed, oversized and deeply nested input", async () => {
    const unsupported = await patch("{}", "application/json");
    expect(unsupported.status).toBe(415);
    expect(unsupported.headers.get("accept-patch")).toBe("application/merge-patch+json");
    expect((await patch("{")).status).toBe(400);
    expect((await patch("[".repeat(66) + "0" + "]".repeat(66))).status).toBe(422);
    expect((await patch('"' + "a".repeat(1024 * 1024) + '"')).status).toBe(413);
    const options = await app.request("/patch/merge", { method: "OPTIONS" });
    expect(options.headers.get("allow")).toBe("OPTIONS, PATCH");
    expect(options.headers.get("accept-patch")).toBe("application/merge-patch+json");
    expect((await app.request("/patch/merge")).status).toBe(405);
  });
  test("treats prototype keys as data", async () => {
    const response = await patch(
      '{"__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}}}',
    );
    const value = await response.json();
    expect(Object.hasOwn(value, "__proto__")).toBe(true);
    expect(Object.prototype).not.toHaveProperty("polluted");
  });
  test("publishes precise OpenAPI media, fields and bodyless HEAD", async () => {
    const spec = (await (await app.request("/openapi.json")).json()) as {
      paths: Record<
        string,
        Record<
          string,
          {
            responses: Record<
              string,
              { headers?: Record<string, unknown>; content?: Record<string, unknown> }
            >;
            requestBody?: { content: Record<string, unknown> };
          }
        >
      >;
    };
    expect(
      spec.paths["/digest/negotiate"]?.get?.responses["200"]?.headers?.["Content-Digest"],
    ).toBeDefined();
    expect(spec.paths["/digest/negotiate"]?.head?.responses["200"]?.content).toBeUndefined();
    expect(
      spec.paths["/links/linkset"]?.get?.responses["200"]?.content?.["application/linkset"],
    ).toBeDefined();
    expect(
      spec.paths["/patch/merge"]?.patch?.requestBody?.content["application/merge-patch+json"],
    ).toBeDefined();
    expect(
      spec.paths["/patch/merge"]?.options?.responses["204"]?.headers?.["Accept-Patch"],
    ).toBeDefined();
  });
});
