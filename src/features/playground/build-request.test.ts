import { describe, expect, test } from "bun:test";
import { buildRequest, type RequestConfig } from "./build-request";
import { pair } from "./types";

const origin = "https://example.test";
const t = (key: string) => key;
const base: Omit<RequestConfig, "onResponseStart"> = {
  path: "/get",
  method: "GET",
  params: [],
  headers: [],
  authType: "none",
  username: "",
  password: "",
  token: "",
  bodyMode: "none",
  body: "",
  formRows: [],
  followRedirect: true,
};

describe("buildRequest", () => {
  test("rejects absolute and protocol-relative paths", () => {
    for (const path of ["https://other.test/get", "//other.test/get", "/\\other.test/get"]) {
      expect(() => buildRequest({ ...base, path }, origin, t)).toThrow();
    }
  });

  test("preserves duplicate query parameters and omits empty keys", () => {
    const request = buildRequest(
      { ...base, path: "/get?a=1", params: [pair("a", "2"), pair("a", "3"), pair("", "ignored")] },
      origin,
      t,
    );
    expect(request.url.searchParams.getAll("a")).toEqual(["1", "2", "3"]);
    expect(request.url.searchParams.has("")).toBe(false);
  });

  test("does not attach a body to GET, HEAD, or OPTIONS", () => {
    for (const method of ["GET", "HEAD", "OPTIONS"] as const) {
      const request = buildRequest({ ...base, method, bodyMode: "json", body: "{}" }, origin, t);
      expect(request.payload).toBeUndefined();
    }
  });

  test("constructs JSON, form, multipart and authorization", () => {
    const json = buildRequest(
      {
        ...base,
        method: "POST",
        bodyMode: "json",
        body: '{"ok":true}',
        authType: "bearer",
        token: "example",
      },
      origin,
      t,
    );
    expect(json.requestHeaders.get("content-type")).toBe("application/json");
    expect(json.requestHeaders.get("authorization")).toBe("Bearer example");
    expect(json.payload).toBe('{"ok":true}');
    const form = buildRequest(
      { ...base, method: "POST", bodyMode: "form", formRows: [pair("x", "a b")] },
      origin,
      t,
    );
    expect(String(form.payload)).toBe("x=a+b");
    const multipart = buildRequest(
      {
        ...base,
        method: "POST",
        bodyMode: "multipart",
        headers: [pair("content-type", "wrong")],
        formRows: [pair("x", "a b")],
      },
      origin,
      t,
    );
    expect(multipart.requestHeaders.has("content-type")).toBe(false);
    expect((multipart.payload as FormData).get("x")).toBe("a b");
  });

  test("encodes non-ASCII basic authentication as UTF-8", () => {
    const request = buildRequest(
      { ...base, authType: "basic", username: "用户", password: "秘密" },
      origin,
      t,
    );
    const bytes = Uint8Array.from(
      atob(request.requestHeaders.get("authorization")!.slice(6)),
      (c) => c.charCodeAt(0),
    );
    expect(new TextDecoder().decode(bytes)).toBe("用户:秘密");
  });
});
