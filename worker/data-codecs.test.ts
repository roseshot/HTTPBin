import { describe, expect, test } from "bun:test";
import app from "./index";
import {
  parseStrictJson,
  canonicalJson,
  encodeCbor,
  decodeCbor,
  base32,
  unbase32,
  base64url,
  unbase64url,
  expandTemplate,
} from "./lib/data-codecs";
import { encoder } from "./lib/http";
import { base64 } from "./lib/bhttp";

describe("RFC 8785 JSON canonicalization", () => {
  test("sorts UTF-16 keys and preserves array order and ECMAScript numbers", () => {
    expect(canonicalJson(parseStrictJson('{"z":1,"10":2,"2":3,"a":[{"b":1,"a":2},-0,1e30]}'))).toBe(
      '{"10":2,"2":3,"a":[{"a":2,"b":1},0,1e+30],"z":1}',
    );
    expect(canonicalJson(parseStrictJson('{"\\u20ac":1,"\\ud83d\\ude00":2,"\\ufb33":3}'))).toBe(
      '{"€":1,"😀":2,"דּ":3}',
    );
    for (const text of ['{"a":1,"\\u0061":2}', '"\\ud800"', "1e999", "[1,]", '{"a":}'])
      expect(() => parseStrictJson(text)).toThrow();
  });
  test("returns exact canonical bytes", async () => {
    const r = await app.request("/json/canonicalize", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: ' { "b":2, "a":1 } ',
    });
    expect(await r.text()).toBe('{"a":1,"b":2}');
  });
});
describe("RFC 8949 CBOR JSON subset", () => {
  test("matches standard wire vectors and round trips", () => {
    expect(encodeCbor([1, 2, 3])).toEqual(Uint8Array.of(131, 1, 2, 3));
    expect(encodeCbor({ a: 1 })).toEqual(Uint8Array.of(161, 97, 97, 1));
    expect(decodeCbor(Uint8Array.of(249, 62, 0))).toBe(1.5);
    const value = { x: [null, true, false, -42, 65536, 1.5, 9007199254740991, "世界"] };
    expect(decodeCbor(encodeCbor(value))).toEqual(value);
    for (const bytes of [
      [159, 255],
      [161, 1, 2],
      [161, 97, 97],
      [1, 2],
      [249, 124, 0],
      [162, 97, 97, 1, 97, 97, 2],
    ])
      expect(() => decodeCbor(Uint8Array.from(bytes))).toThrow();
  });
  test("encodes actual binary and accepts raw or base64 decode", async () => {
    const r = await app.request("/cbor/encode", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: '{"a":1}',
    });
    expect(r.headers.get("content-type")).toBe("application/cbor");
    const bytes = new Uint8Array(await r.arrayBuffer());
    for (const [contentType, body] of [
      ["application/cbor", bytes],
      ["text/plain", base64(bytes)],
    ] as const) {
      const d = await app.request("/cbor/decode", {
        method: "POST",
        headers: { "content-type": contentType },
        body,
      });
      expect(await d.json()).toEqual({ a: 1 });
    }
  });
});
describe("RFC 4648 and compact JWS", () => {
  test("matches RFC Base32 vectors and rejects noncanonical padding bits", () => {
    for (const [text, encoded] of [
      ["", ""],
      ["f", "MY======"],
      ["fo", "MZXQ===="],
      ["foo", "MZXW6==="],
      ["foob", "MZXW6YQ="],
      ["fooba", "MZXW6YTB"],
      ["foobar", "MZXW6YTBOI======"],
    ] as const) {
      expect(base32(encoder.encode(text))).toBe(encoded);
      expect(new TextDecoder().decode(unbase32(encoded))).toBe(text);
    }
    expect(() => unbase32("MZ======")).toThrow();
    expect(base64url(Uint8Array.of(251, 255))).toBe("-_8");
    expect(unbase64url("-_8")).toEqual(Uint8Array.of(251, 255));
    expect(() => unbase64url("-_9")).toThrow();
  });
  test("verifies a compact HS256 signature and rejects changed payload or alg", async () => {
    const signed = await app.request("/jws/sign", { method: "POST", body: "hello" });
    expect(signed.headers.get("content-type")).toBe("application/jose");
    const compact = await signed.text(),
      parts = compact.split(".");
    expect(parts[1]).toBe("aGVsbG8");
    expect(compact).toBe(
      "eyJhbGciOiJIUzI1NiIsImtpZCI6Imh0dHBiaW4tandzLWRlbW8ifQ.aGVsbG8.Wf0rO6MUaL_n9_1N9oTaHR-m5pz-7LxTIXn81SJJR9I",
    );
    const verify = (body: string) =>
      app.request("/jws/verify", {
        method: "POST",
        headers: { "content-type": "application/jose" },
        body,
      });
    expect(await (await verify(compact)).json()).toEqual({
      verified: true,
      algorithm: "HS256",
      authenticated: false,
      payloadBase64url: "aGVsbG8",
    });
    expect((await verify(parts[0] + ".YQ." + parts[2])).status).toBe(422);
    expect((await verify("eyJhbGciOiJub25lIn0." + parts[1] + ".")).status).toBe(400);
  });
  test("base encoding endpoints round trip bytes", async () => {
    for (const path of ["/encoding/base32", "/encoding/base64url"]) {
      const encoded = await (await app.request(path, { method: "POST", body: "hello" })).text();
      const result = await app.request(path + "?mode=decode", { method: "POST", body: encoded });
      expect(result.headers.get("content-type")).toBe("application/octet-stream");
      expect(await result.text()).toBe("hello");
    }
  });
});
describe("RFC 6570 scalar URI templates", () => {
  test("expands RFC examples, prefixes, missing values and reserved characters", () => {
    const variables = {
      var: "value",
      hello: "Hello World!",
      path: "/foo/bar",
      empty: "",
      unicode: "😀x",
    };
    for (const [template, result] of [
      ["{var}", "value"],
      ["{hello}", "Hello%20World%21"],
      ["{+path}/here", "/foo/bar/here"],
      ["{#path}", "#/foo/bar"],
      ["X{.var}", "X.value"],
      ["{/var,missing}", "/value"],
      ["{;empty}", ";empty"],
      ["{?var,empty}", "?var=value&empty="],
      ["{&var}", "&var=value"],
      ["{unicode:1}", "%F0%9F%98%80"],
    ] as const)
      expect(expandTemplate({ template, variables })).toBe(result);
    expect(expandTemplate({ template: "{x*}", variables: { x: ["a"] } })).toBe("a");
  });
});
