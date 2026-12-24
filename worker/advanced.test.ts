import { describe, expect, test } from "bun:test";
import app from "./index";
import { base64, bhttpFixture, decodeBhttp } from "./lib/bhttp";
import {
  dictionaryHash,
  dictionaryContent,
  concealedExample,
  dczFrame,
} from "./lib/advanced-fixtures";
import { digestBytes } from "./lib/protocol";
import { encoder } from "./lib/http";

describe("Advanced RFC fixtures", () => {
  test("signs and verifies exact request content with an independently generated HMAC vector", async () => {
    const signed = await app.request("/signature/sign", { method: "POST", body: "hello" });
    const result = (await signed.json()) as { headers: Record<string, string> };
    expect(result.headers.Signature).toBe("sig1=:LcqjrtKW/oorT5USTPt3JScJ0U1RbDK8iisLvTmKOzo=:");
    const verify = (body: string, headers = result.headers) =>
      app.request("/signature/verify", { method: "POST", body, headers });
    expect((await verify("hello")).status).toBe(200);
    expect((await verify("changed")).status).toBe(422);
    expect(
      (
        await verify("hello", {
          ...result.headers,
          Signature: "sig1=:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=:",
        })
      ).status,
    ).toBe(422);
    expect((await verify("hello", {})).status).toBe(400);
  });
  test("encodes and decodes request and response, including legal truncation and padding", async () => {
    const res = await app.request("/bhttp/encode");
    expect(res.headers.get("content-type")).toBe("message/bhttp");
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(base64(bytes)).toBe("AANHRVQFaHR0cHMMZXhhbXBsZS50ZXN0BC9nZXQAAAA=");
    const decoded = await app.request("/bhttp/decode", {
      method: "POST",
      headers: { "content-type": "message/bhttp" },
      body: bytes,
    });
    expect(await decoded.json()).toEqual({
      kind: "request",
      control: { method: "GET", scheme: "https", authority: "example.test", path: "/get" },
      informational: [],
      headers: [],
      contentBase64: "",
      trailers: [],
      padding: 0,
    });
    expect(decodeBhttp(bytes.slice(0, -3)).kind).toBe("request");
    expect(decodeBhttp(bhttpFixture("response")).contentBase64).toBe("aGVsbG8=");
    expect(() => decodeBhttp(Uint8Array.of(2))).toThrow();
    expect(() => decodeBhttp(Uint8Array.of(...bytes, 1))).toThrow();
    expect(decodeBhttp(Uint8Array.of(...bytes, 0)).padding).toBe(1);
    expect(
      (
        await app.request("/bhttp/decode", {
          method: "POST",
          headers: { "content-type": "text/plain" },
          body: base64(bytes),
        })
      ).status,
    ).toBe(200);
  });
  test("advertises the matching dictionary and serves actual dcz bytes only when negotiated", async () => {
    const dictionary = await app.request("https://example.test/compression/dictionary");
    expect(dictionary.headers.get("use-as-dictionary")).toBe('match="/compression/dcz"');
    expect(
      base64(await digestBytes(new Uint8Array(await dictionary.arrayBuffer()), "sha-256")),
    ).toBe(dictionaryHash);
    const headers = {
      "accept-encoding": "dcz, identity;q=0",
      "available-dictionary": ":" + dictionaryHash + ":",
    };
    const result = await app.request("https://example.test/compression/dcz", { headers });
    expect(result.headers.get("content-encoding")).toBe("dcz");
    expect(base64(new Uint8Array(await result.arrayBuffer()))).toBe(dczFrame);
    const head = await app.request("https://example.test/compression/dcz", {
      method: "HEAD",
      headers,
    });
    expect(head.headers.get("content-encoding")).toBe("dcz");
    expect(await head.text()).toBe("");
    expect(
      (
        await app.request("https://example.test/compression/dcz", {
          headers: { ...headers, "available-dictionary": ":bad:" },
        })
      ).status,
    ).toBe(406);
    expect((await app.request("http://example.test/compression/dcz", { headers })).status).toBe(
      406,
    );
    const fallback = await app.request("https://example.test/compression/dcz");
    expect(fallback.headers.has("content-encoding")).toBe(false);
    expect(await fallback.text()).toBe(dictionaryContent);
    expect(Number(fallback.headers.get("content-length"))).toBe(
      encoder.encode(dictionaryContent).length,
    );
  });
  test("verifies offline Ed25519 Concealed vector without claiming TLS authentication", async () => {
    const check = (value: unknown) =>
      app.request("/auth/concealed", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(value),
      });
    const response = await check(concealedExample);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      verified: true,
      signatureScheme: "ed25519",
      tlsBound: false,
      authenticated: false,
    });
    expect(
      (await check({ ...concealedExample, verification: "AAAAAAAAAAAAAAAAAAAAAA" })).status,
    ).toBe(422);
    expect((await check({ ...concealedExample, proof: "invalid" })).status).toBe(400);
    expect((await app.request("/auth/concealed", { method: "OPTIONS" })).headers.get("allow")).toBe(
      "OPTIONS, POST",
    );
  });
});
