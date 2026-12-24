import { describe, expect, test } from "bun:test";
import app from "./index";
import { encoder } from "./lib/http";
import { base64, fromBase64 } from "./lib/bhttp";
import { signCose, verifyCose } from "./lib/cose-fixtures";
import { decodeCbor, decodeCborSequence, expandTemplate } from "./lib/data-codecs";
import { decryptJwe, jwkThumbprint } from "./lib/jose-fixtures";

const sample =
  "eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2R0NNIiwia2lkIjoiaHR0cGJpbi1qd2UtZGVtbyJ9..AAECAwQFBgcICQoL.L2e6d6o.yqpz3V3PEhkhrezLROZpPA";
const publicJwk = { kty: "OKP", crv: "Ed25519", x: "A6EHv_POEL4dcN0Y50vAmWfk1jCbpQ1fHdyGZBJVMbg" };
const thumbprint = "1IG2tMH7J2wbJZnOf8LJzQitKf7LMvoAElsuDMVM54Y";
describe("RFC 7516 and 7518 compact JWE", () => {
  test("decrypts independent AES-GCM vector and rejects tampering", async () => {
    expect(new TextDecoder().decode(await decryptJwe(sample))).toBe("hello");
    const parts = sample.split(".");
    const bad = [...parts.slice(0, 4), "AAAAAAAAAAAAAAAAAAAAAA"].join(".");
    const r = await app.request("/jwe/decrypt", {
      method: "POST",
      headers: { "content-type": "application/jose" },
      body: bad,
    });
    expect(r.status).toBe(422);
    expect(
      (
        await app.request("/jwe/decrypt", {
          method: "POST",
          headers: { "content-type": "application/jose" },
          body: "bad",
        })
      ).status,
    ).toBe(400);
  });
  test("encrypts binary or empty payload with random IV and round trips", async () => {
    for (const body of [Uint8Array.of(0, 1, 255), new Uint8Array()]) {
      const r = await app.request("/jwe/encrypt", { method: "POST", body });
      expect(r.headers.get("content-type")).toBe("application/jose");
      const compact = await r.text();
      expect(compact.split(".")).toHaveLength(5);
      expect(compact.split(".")[1]).toBe("");
      expect(await decryptJwe(compact)).toEqual(body);
      const again = await app.request("/jwe/encrypt", { method: "POST", body });
      expect((await again.text()).split(".")[2]).not.toBe(compact.split(".")[2]);
    }
  });
});
describe("RFC 7638 and 9278 public JWK identifiers", () => {
  test("matches independent SHA-256 thumbprint, ignores optional metadata", async () => {
    expect(await jwkThumbprint(publicJwk)).toBe(thumbprint);
    expect(await jwkThumbprint({ ...publicJwk, kid: "other", alg: "EdDSA" })).toBe(thumbprint);
    const r = await app.request("/jwk/thumbprint-uri", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(publicJwk),
    });
    expect(await r.json()).toEqual({
      algorithm: "sha-256",
      uri: "urn:ietf:params:oauth:jwk-thumbprint:sha-256:" + thumbprint,
    });
  });
  test("rejects private or symmetric JWKs and invalid public encoding", async () => {
    for (const body of [
      { ...publicJwk, d: "secret" },
      { kty: "oct", k: "AA" },
      { ...publicJwk, x: "AA" },
      { kty: "RSA", n: "AAE", e: "AQAB" },
    ]) {
      const r = await app.request("/jwk/thumbprint", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      expect(r.status).toBe(400);
    }
  });
});
describe("RFC 8742 CBOR sequence subset", () => {
  test("decodes concatenated items without accepting trailing data in single decoder", () => {
    const bytes = Uint8Array.of(1, 2, 99, 102, 111, 111, 246);
    expect(decodeCborSequence(bytes)).toEqual([1, 2, "foo", null]);
    expect(decodeCborSequence(new Uint8Array())).toEqual([]);
    expect(() => decodeCbor(bytes)).toThrow();
    expect(() => decodeCborSequence(Uint8Array.of(1, 98, 97))).toThrow();
    expect(() => decodeCborSequence(new Uint8Array(101))).toThrow();
  });
  test("streams and parses binary sequence; HEAD has no body", async () => {
    const r = await app.request("/stream/cbor-seq/3");
    expect(r.headers.get("content-type")).toBe("application/cbor-seq");
    const bytes = new Uint8Array(await r.arrayBuffer());
    expect(decodeCborSequence(bytes)).toEqual([{ id: 0 }, { id: 1 }, { id: 2 }]);
    expect(await (await app.request("/stream/cbor-seq/3", { method: "HEAD" })).text()).toBe("");
    const parsed = await app.request("/cbor-seq/parse", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: base64(bytes),
    });
    expect(await parsed.json()).toEqual({ records: [{ id: 0 }, { id: 1 }, { id: 2 }] });
  });
});
describe("RFC 6570 composite expansion", () => {
  test("expands lists and associative arrays with explode and named operators", () => {
    const variables = {
      list: ["red", "green", "blue"],
      keys: { semi: ";", dot: ".", comma: "," },
      empty: [],
      blank: [""],
      emptyMap: {},
      unicode: "😀x",
    };
    const examples = [
      ["{list}", "red,green,blue"],
      ["{/list*}", "/red/green/blue"],
      ["{?list*}", "?list=red&list=green&list=blue"],
      ["{?keys}", "?keys=semi,%3B,dot,.,comma,%2C"],
      ["{?keys*}", "?semi=%3B&dot=.&comma=%2C"],
      ["{+keys*}", "semi=;,dot=.,comma=,"],
      ["{;blank*}", ";blank"],
      ["{?empty,emptyMap}", ""],
      ["{unicode:1}", "%F0%9F%98%80"],
    ];
    for (const [template, expected] of examples)
      expect(expandTemplate({ template, variables })).toBe(expected!);
    expect(() => expandTemplate({ template: "{list:1}", variables })).toThrow();
    expect(() => expandTemplate({ template: "{bad*}", variables: { bad: [1] } })).toThrow();
    expect(
      encoder.encode(expandTemplate({ template: "{?x*}", variables: { x: { a: "b" } } })).length,
    ).toBe(4);
  });
});

describe("RFC 9052 and 9864 COSE Sign1", () => {
  const wireSample =
    "0oRDoQEyoEVoZWxsb1hAIgc1FQDQVtONUpidysloSr5qdFJmYvkD4NBe0bFg3ngHQF7YkwU54XzScPIgpModFDHxuSm4zYPN8mkfzwODDA==";
  test("matches independently generated Ed25519 vector and verifies raw or base64 input", async () => {
    const r = await app.request("/cose/sign", { method: "POST", body: "hello" });
    expect(r.headers.get("content-type")).toBe('application/cose; cose-type="cose-sign1"');
    const wire = new Uint8Array(await r.arrayBuffer());
    expect(base64(wire)).toBe(wireSample);
    const expected = {
      verified: true,
      algorithm: "Ed25519",
      coseAlgorithm: -19,
      authenticated: false,
      payloadBase64: "aGVsbG8=",
    };
    for (const [type, body] of [
      ["application/cose", wire],
      ["text/plain", wireSample],
    ] as const) {
      const verified = await app.request("/cose/verify", {
        method: "POST",
        headers: { "content-type": type },
        body,
      });
      expect(await verified.json()).toEqual(expected);
    }
    const text = await app.request("/cose/sign?format=base64", { method: "POST", body: "hello" });
    expect(await text.text()).toBe(wireSample);
  });
  test("handles byte string size boundaries, malformed messages and tampered signatures", async () => {
    for (const length of [0, 23, 24, 255, 256, 65535, 65536, 524288]) {
      const payload = new Uint8Array(length).fill(165);
      expect(await verifyCose(await signCose(payload))).toEqual(payload);
    }
    const wire = fromBase64(wireSample);
    const bad = wire.slice();
    bad[8] = bad[8]! ^ 1;
    const check = (body: Uint8Array<ArrayBuffer>) =>
      app.request("/cose/verify", {
        method: "POST",
        headers: { "content-type": "application/cose" },
        body,
      });
    expect((await check(bad)).status).toBe(422);
    expect((await check(wire.slice(0, -1))).status).toBe(400);
    const wrongAlgorithm = wire.slice();
    wrongAlgorithm[5] = 0x27;
    expect((await check(wrongAlgorithm)).status).toBe(400);
    expect(
      (await app.request("/cose/sign", { method: "POST", body: new Uint8Array(524289) })).status,
    ).toBe(413);
  });
});
