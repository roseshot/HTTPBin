import { describe, expect, test } from "bun:test";
import app from "./index";
import { base64, decodeBhttp, encodeBhttp, fromBase64 } from "./lib/bhttp";
import {
  dcbFrame,
  dictionaryHash,
  dictionaryContent,
  ed25519SignatureInput,
  ed25519PublicKey,
} from "./lib/advanced-fixtures";

describe("Advanced codec extensions", () => {
  test("produces a real dictionary-compressed Brotli fixture and negotiates its hash", async () => {
    const dictionary = await app.request("https://example.test/compression/dictionary?coding=dcb");
    expect(dictionary.headers.get("use-as-dictionary")).toBe('match="/compression/dcb"');
    const headers = {
      "accept-encoding": "dcb, identity;q=0",
      "available-dictionary": ":" + dictionaryHash + ":",
    };
    const result = await app.request("https://example.test/compression/dcb", { headers });
    expect(result.headers.get("content-encoding")).toBe("dcb");
    const bytes = new Uint8Array(await result.arrayBuffer());
    expect(base64(bytes)).toBe(dcbFrame);
    expect(bytes.slice(0, 4)).toEqual(Uint8Array.of(255, 68, 67, 66));
    expect(base64(bytes.slice(4, 36))).toBe(dictionaryHash);
    expect(
      (
        await app.request("https://example.test/compression/dcb", { method: "HEAD", headers })
      ).headers.get("content-encoding"),
    ).toBe("dcb");
    expect(
      (
        await app.request("https://example.test/compression/dcb", {
          headers: { ...headers, "available-dictionary": ":bad:" },
        })
      ).status,
    ).toBe(406);
    expect(await (await app.request("https://example.test/compression/dcb")).text()).toBe(
      dictionaryContent,
    );
  });
  test("uses an independently generated Ed25519 signature vector and rejects tampering", async () => {
    const signed = await app.request("/signature/sign?alg=ed25519", {
      method: "POST",
      body: "hello",
    });
    const value = (await signed.json()) as { headers: Record<string, string>; publicKey: string };
    expect(value.publicKey).toBe(ed25519PublicKey);
    expect(value.headers["Signature-Input"]).toBe(ed25519SignatureInput);
    expect(value.headers.Signature).toBe(
      "sig1=:damDVdsy5OoMBcpcQYya1FAg0JsfNvICTiX7c4ptItBtiQ6YffAH+RS0l0BVrt/20KykD89hUf/0mJdFHWq/AQ==:",
    );
    const verify = (body: string, headers = value.headers) =>
      app.request("/signature/verify", { method: "POST", body, headers });
    expect(await (await verify("hello")).json()).toEqual({
      verified: true,
      algorithm: "ed25519",
      authenticated: false,
      bytes: 5,
    });
    expect((await verify("changed")).status).toBe(422);
    expect(
      (
        await verify("hello", {
          ...value.headers,
          Signature: "sig1=:" + base64(new Uint8Array(64)) + ":",
        })
      ).status,
    ).toBe(422);
  });
  test("custom Binary HTTP encoder round trips both framing modes", async () => {
    const message: ReturnType<typeof decodeBhttp> = {
      kind: "response",
      control: { status: 201 },
      informational: [{ status: 103, headers: [["link", "</get>"]] }],
      headers: [
        ["x-test", "demo"],
        ["x-test", "again"],
      ],
      contentBase64: "AAH/",
      trailers: [["x-end", "yes"]],
      padding: 3,
    };
    for (const framing of ["known", "indeterminate"]) {
      const result = await app.request("/bhttp/encode?framing=" + framing, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(message),
      });
      expect(result.status).toBe(200);
      expect(result.headers.get("content-type")).toBe("message/bhttp");
      expect(decodeBhttp(new Uint8Array(await result.arrayBuffer()))).toEqual(message);
    }
    expect(
      decodeBhttp(
        encodeBhttp({
          kind: "request",
          control: { method: "GET", scheme: "https", authority: "example.test", path: "/get" },
        }),
      ).contentBase64,
    ).toBe("");
    expect(() => encodeBhttp({ ...message, headers: [["X-Test", "bad"]] })).toThrow();
    expect(() => encodeBhttp({ ...message, contentBase64: "bad" })).toThrow();
    expect(() => encodeBhttp({ ...message, padding: -1 })).toThrow();
    expect(() => encodeBhttp({ ...message, control: { status: 101 } })).toThrow();
    expect(fromBase64("AAH/").length).toBe(3);
  });
});
describe("RFC 7464 JSON Text Sequences", () => {
  test("streams RS-prefixed records and bodyless HEAD", async () => {
    const response = await app.request("/stream/json-seq/3");
    expect(response.headers.get("content-type")).toBe("application/json-seq");
    expect(await response.text()).toBe('\u001e{"id":0}\n\u001e{"id":1}\n\u001e{"id":2}\n');
    expect(await (await app.request("/stream/json-seq/3", { method: "HEAD" })).text()).toBe("");
    expect((await app.request("/stream/json-seq/100?interval=1000")).status).toBe(400);
  });
  test("recovers after malformed records and truncated top-level scalars", async () => {
    const parse = (body: string) =>
      app.request("/json-seq/parse", {
        method: "POST",
        headers: { "content-type": "application/json-seq" },
        body,
      });
    const response = await parse('\u001e{"ok":true}\n\u001e{bad}\n\u001e42\u001e\u001e"next"\n');
    expect(await response.json()).toEqual({
      records: [
        { index: 0, value: { ok: true } },
        { index: 3, value: "next" },
      ],
      errors: [1, 2],
    });
    expect(await (await parse("")).json()).toEqual({ records: [], errors: [] });
    expect((await parse("not a sequence")).status).toBe(400);
    expect((await parse("\u001e0\n".repeat(101))).status).toBe(413);
  });
});
