import type { Endpoint, Method } from "../../../shared/endpoints";
import type { AuthType, BodyMode } from "./types";

type SampleField = { key: string; value: string };

export interface EndpointRequestDefaults {
  path: string;
  method: Method;
  params: SampleField[];
  headers: SampleField[];
  bodyMode: BodyMode;
  body: string;
  authType: AuthType;
  username: string;
  password: string;
  token: string;
}

const DEFAULT_JSON_BODY = '{\n  "hello": "world"\n}';
const DIGEST_BODY = "hello";
const DIGEST_HEADER = "sha-256=:LPJNul+wow4m6DsqxbninhsWHlwfp0JecwQzYpOLmCQ=:";

export function endpointRequestDefaults(endpoint: Endpoint): EndpointRequestDefaults {
  const samplePath =
    endpoint.example ??
    endpoint.path.replace(
      /\{([^}]+)\}/g,
      (_match, name: string) =>
        endpoint.parameters?.find((parameter) => parameter.in === "path" && parameter.name === name)
          ?.example ?? "1",
    );
  const sampleUrl = new URL(samplePath, "https://example.invalid");
  const params = Array.from(sampleUrl.searchParams, ([key, value]) => ({ key, value }));
  const headers: SampleField[] = [];

  for (const parameter of endpoint.parameters ?? []) {
    if (parameter.example === undefined) continue;
    const field = { key: parameter.name, value: parameter.example };
    if (parameter.in === "query" && !params.some((item) => item.key === field.key))
      params.push(field);
    if (
      parameter.in === "header" &&
      !headers.some((item) => item.key.toLowerCase() === field.key.toLowerCase())
    )
      headers.push(field);
  }

  let bodyMode: BodyMode = "json";
  let body = DEFAULT_JSON_BODY;
  if (endpoint.path === "/digest/verify") {
    bodyMode = "text";
    body = DIGEST_BODY;
    headers.push({ key: "Content-Digest", value: DIGEST_HEADER });
  } else if (endpoint.path === "/headers/forwarded") {
    bodyMode = "text";
    body = 'for="[2001:db8::1]";proto=https, for=_hidden';
  } else if (endpoint.path === "/headers/link") {
    bodyMode = "text";
    body = '</get>; rel="next"; title="Example"';
  } else if (endpoint.path === "/conditional/resource" && endpoint.method === "PUT") {
    body = JSON.stringify({ title: "Updated" }, null, 2);
  } else if (endpoint.path === "/cose/sign") {
    bodyMode = "text";
    body = "hello";
  } else if (endpoint.path === "/cose/verify") {
    bodyMode = "text";
    body =
      "0oRDoQEyoEVoZWxsb1hAIgc1FQDQVtONUpidysloSr5qdFJmYvkD4NBe0bFg3ngHQF7YkwU54XzScPIgpModFDHxuSm4zYPN8mkfzwODDA==";
  } else if (endpoint.path === "/jwe/encrypt") {
    bodyMode = "text";
    body = "hello";
  } else if (endpoint.path === "/jwe/decrypt") {
    bodyMode = "text";
    body =
      "eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2R0NNIiwia2lkIjoiaHR0cGJpbi1qd2UtZGVtbyJ9..AAECAwQFBgcICQoL.L2e6d6o.yqpz3V3PEhkhrezLROZpPA";
  } else if (endpoint.path.startsWith("/jwk/thumbprint")) {
    body = JSON.stringify(
      { kty: "OKP", crv: "Ed25519", x: "A6EHv_POEL4dcN0Y50vAmWfk1jCbpQ1fHdyGZBJVMbg" },
      null,
      2,
    );
  } else if (endpoint.path === "/cbor-seq/parse") {
    bodyMode = "text";
    body = "AQJjZm9v9g==";
  } else if (endpoint.path === "/cbor/decode") {
    bodyMode = "text";
    body = "oWFhAQ==";
  } else if (endpoint.path === "/uri-template/expand") {
    body = JSON.stringify(
      { template: "/search{?q,page}", variables: { q: "hello world", page: "2" } },
      null,
      2,
    );
  } else if (endpoint.path === "/jws/sign" || endpoint.path.startsWith("/encoding/base")) {
    bodyMode = "text";
    body = "hello";
  } else if (endpoint.path === "/jws/verify") {
    bodyMode = "text";
    body =
      "eyJhbGciOiJIUzI1NiIsImtpZCI6Imh0dHBiaW4tandzLWRlbW8ifQ.aGVsbG8.Wf0rO6MUaL_n9_1N9oTaHR-m5pz-7LxTIXn81SJJR9I";
  } else if (endpoint.path === "/signature/sign" || endpoint.path === "/signature/verify") {
    bodyMode = "text";
    body = "hello";
  } else if (endpoint.path === "/bhttp/encode" && endpoint.method === "POST") {
    body = JSON.stringify(
      {
        kind: "response",
        control: { status: 200 },
        headers: [["content-type", "text/plain"]],
        contentBase64: "aGVsbG8=",
        trailers: [],
        padding: 0,
      },
      null,
      2,
    );
  } else if (endpoint.path === "/json-seq/parse") {
    bodyMode = "text";
    body = '\u001e{"hello":"world"}\n\u001e42\n';
    headers.push({ key: "Content-Type", value: "application/json-seq" });
  } else if (endpoint.path === "/bhttp/decode") {
    bodyMode = "text";
    body = "AANHRVQFaHR0cHMMZXhhbXBsZS50ZXN0BC9nZXQAAAA=";
  } else if (endpoint.path === "/auth/concealed") {
    body = JSON.stringify(
      {
        exporter: "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8gISIjJCUmJygpKissLS4v",
        publicKey: "A6EHv_POEL4dcN0Y50vAmWfk1jCbpQ1fHdyGZBJVMbg",
        proof:
          "W5OmQ1rzz_hrOcR98t0aBZ9Yo4zwXjNSOpizPpdWmTUTs6KY-pQ-f4OZtGLN5oqbRO4BQpLCEQVwD2adbA4vCQ",
        verification: "ICEiIyQlJicoKSorLC0uLw",
      },
      null,
      2,
    );
  } else if (endpoint.path === "/patch/json") {
    body = JSON.stringify(
      [
        { op: "replace", path: "/title", value: "Updated" },
        { op: "remove", path: "/obsolete" },
      ],
      null,
      2,
    );
  } else if (endpoint.path === "/structured-fields/serialize") {
    body = JSON.stringify(
      {
        count: { value: { type: "integer", value: 42 }, params: {} },
        active: { value: { type: "boolean", value: true }, params: {} },
      },
      null,
      2,
    );
  } else if (endpoint.path === "/structured-fields/parse") {
    bodyMode = "text";
    body = 'count=42, active, updated=@1735689600, tags=("http" "test")';
  } else if (endpoint.path === "/patch/merge") {
    body = JSON.stringify({ title: "Updated", author: { active: null }, obsolete: null }, null, 2);
  } else if (endpoint.path === "/prefer") {
    bodyMode = "none";
    headers.push({ key: "Prefer", value: "return=minimal" });
  }

  const basic =
    endpoint.path.startsWith("/basic-auth/") || endpoint.path.startsWith("/hidden-basic-auth/");
  const bearer = endpoint.path === "/bearer";
  const pathValue = (key: string) =>
    endpoint.parameters?.find((parameter) => parameter.in === "path" && parameter.name === key)
      ?.example ?? "";

  return {
    path: sampleUrl.pathname,
    method: endpoint.method === "ANY" ? "GET" : endpoint.method,
    params,
    headers,
    bodyMode,
    body,
    authType: basic ? "basic" : bearer ? "bearer" : "none",
    username: basic ? pathValue("user") : "",
    password: basic ? pathValue("passwd") : "",
    token: bearer ? "demo-token" : "",
  };
}
