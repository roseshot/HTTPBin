import { endpoints, type Endpoint } from "../../shared/endpoints";

const binary = { schema: { type: "string", format: "binary" } };
const successContent = {
  "application/json": { schema: { type: "object", additionalProperties: true } },
  "text/plain": { schema: { type: "string" } },
  "application/octet-stream": binary,
};

function security(endpoint: Endpoint) {
  if (endpoint.path.startsWith("/basic-auth/")) return [{ basicAuth: [] }];
  if (endpoint.path.startsWith("/digest-auth/")) return [{ digestAuth: [] }];
  if (endpoint.path === "/bearer") return [{ bearerAuth: [] }];
  return undefined;
}

function operation(endpoint: Endpoint, method: string): Record<string, unknown> {
  const parameters = (endpoint.parameters ?? []).map((param) => ({
    name: param.name,
    in: param.in,
    description: param.description,
    required: param.required ?? false,
    schema: { type: "string", ...(param.example ? { example: param.example } : {}) },
  }));
  const sendsBody =
    ["post", "put", "patch", "delete", "query"].includes(method) &&
    (endpoint.method === "ANY" || endpoint.method === method.toUpperCase());
  const media =
    endpoint.path === "/image"
      ? {
          "image/png": binary,
          "image/jpeg": binary,
          "image/webp": binary,
          "image/svg+xml": { schema: { type: "string" } },
          "image/gif": binary,
          "image/avif": binary,
          "image/bmp": binary,
          "image/x-icon": binary,
        }
      : successContent;
  return {
    tags: [endpoint.group],
    summary: endpoint.summary,
    description: endpoint.description,
    operationId: (method + "_" + endpoint.path).replace(/[^a-zA-Z0-9]+/g, "_"),
    ...(parameters.length ? { parameters } : {}),
    ...(sendsBody
      ? {
          requestBody: {
            required: false,
            content: {
              "application/json": { schema: {} },
              "text/plain": { schema: { type: "string" } },
              "application/octet-stream": binary,
              "application/x-www-form-urlencoded": {
                schema: { type: "object", additionalProperties: { type: "string" } },
              },
              "multipart/form-data": { schema: { type: "object", additionalProperties: true } },
            },
          },
        }
      : {}),
    ...(security(endpoint) ? { security: security(endpoint) } : {}),
    responses: {
      "200": {
        description: "Successful response",
        ...(method === "head" || method === "options" ? {} : { content: media }),
      },
      "204": { description: "No content" },
      "206": {
        description: "Partial content",
        content: { "multipart/byteranges": binary, "application/octet-stream": binary },
      },
      "302": { description: "Redirect" },
      "304": { description: "Not modified" },
      "400": { description: "Invalid request" },
      "401": { description: "Authentication required" },
      "405": {
        description: "Method not allowed",
        headers: { Allow: { schema: { type: "string" } } },
      },
      "406": { description: "Not acceptable" },
      "412": { description: "Precondition failed" },
      "413": { description: "Payload too large" },
      "415": { description: "Unsupported media type" },
      "422": { description: "Unprocessable content" },
      "416": { description: "Range not satisfiable" },
      default: { description: "Response status selected by the request or runtime" },
    },
  };
}

function supportedMethods(endpoint: Endpoint): string[] {
  if (endpoint.method === "ANY")
    return ["get", "head", "post", "put", "patch", "delete", "query", "options"];
  if (endpoint.method === "GET") return ["get", "head", "options"];
  return [endpoint.method.toLowerCase(), "options"];
}

export function openApi(origin: string) {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const endpoint of endpoints) {
    paths[endpoint.path] ??= {};
    const pathOperations = paths[endpoint.path];
    if (!pathOperations) throw new Error("Failed to initialize OpenAPI path.");
    for (const method of supportedMethods(endpoint))
      pathOperations[method] = operation(endpoint, method);
  }
  const responseHeaderPath = paths["/response-headers"];
  const responseHeaderEndpoint = endpoints.find((item) => item.path === "/response-headers");
  if (responseHeaderPath && responseHeaderEndpoint)
    responseHeaderPath.post = operation(responseHeaderEndpoint, "post");
  const query = paths["/query"]?.query as Record<string, unknown> | undefined;
  if (query) {
    query.requestBody = { required: true, content: { "application/json": { schema: {} } } };
    query.responses = {
      ...(query.responses as Record<string, unknown>),
      "200": {
        description: "Processed safe, idempotent query",
        content: { "application/json": { schema: { type: "object" } } },
        headers: { "Accept-Query": { schema: { type: "string" } } },
      },
    };
  }
  const digest = paths["/digest/generate/{algorithm}"]?.get as Record<string, unknown> | undefined;
  if (digest)
    (digest.responses as Record<string, unknown>)["200"] = {
      description: "Digest-bearing content",
      content: { "text/plain": { schema: { type: "string" } } },
      headers: {
        "Content-Digest": { schema: { type: "string" } },
        "Repr-Digest": { schema: { type: "string" } },
      },
    };

  const retry = paths["/retry-after/{seconds}"];
  if (retry) {
    for (const method of ["get", "head"]) {
      const entry = retry[method] as Record<string, unknown> | undefined;
      if (!entry) continue;
      const response = (description: string) => ({
        description,
        headers: {
          "Retry-After": { schema: { type: "string" }, description: "Delay-seconds or HTTP-date" },
        },
        ...(method === "head"
          ? {}
          : { content: { "application/problem+json": { schema: { type: "object" } } } }),
      });
      entry.responses = {
        "429": response("Simulated rate limit"),
        "503": response("Simulated service unavailability"),
        "400": { description: "Invalid retry parameters" },
        "405": { description: "Method not allowed" },
      };
    }
  }

  // Describe fixture-specific media, status codes and response fields.
  const fixtures = [
    {
      path: "/stream/incremental/{n}",
      code: "200",
      field: "Incremental",
      media: "application/x-ndjson",
      description: "Incremental NDJSON stream",
    },
    {
      path: "/cache/groups/{group}",
      code: "200",
      field: "Cache-Groups",
      media: "application/json",
      description: "Grouped cacheable response",
    },
    {
      path: "/cache/groups/{group}/invalidate",
      code: "204",
      field: "Cache-Group-Invalidation",
      media: "",
      description: "Invalidation signal",
    },
    {
      path: "/.well-known/api-catalog",
      code: "200",
      field: "",
      media: "application/linkset+json",
      description: "API catalog Linkset",
    },
    {
      path: "/links/template",
      code: "200",
      field: "Link-Template",
      media: "application/json",
      description: "Templated link",
    },
    {
      path: "/cache/status",
      code: "200",
      field: "Cache-Status",
      media: "application/json",
      description: "Simulated cache outcome",
    },
    {
      path: "/proxy/status",
      code: "200",
      field: "Proxy-Status",
      media: "application/json",
      description: "Simulated proxy success",
    },
    {
      path: "/proxy/status",
      code: "502",
      field: "Proxy-Status",
      media: "application/problem+json",
      description: "Simulated gateway failure",
    },
    {
      path: "/proxy/status",
      code: "504",
      field: "Proxy-Status",
      media: "application/problem+json",
      description: "Simulated gateway timeout",
    },
  ];
  for (const fixture of fixtures) {
    const methods = paths[fixture.path];
    if (!methods) continue;
    for (const method of ["get", "head", "post"]) {
      const entry = methods[method] as Record<string, unknown> | undefined;
      if (!entry) continue;
      if (fixture.code === "200" || fixture.code === "204") {
        entry.responses = {
          "400": { description: "Invalid fixture parameters" },
          "405": {
            description: "Method not allowed",
            headers: { Allow: { schema: { type: "string" } } },
          },
        };
      }
      const responses = entry.responses as Record<string, unknown>;
      responses[fixture.code] = {
        description: fixture.description,
        ...(fixture.field ? { headers: { [fixture.field]: { schema: { type: "string" } } } } : {}),
        ...(method !== "head" && fixture.media
          ? {
              content: {
                [fixture.media]: {
                  schema: { type: fixture.media === "application/x-ndjson" ? "string" : "object" },
                },
              },
            }
          : {}),
      };
      if (method === "post" && fixture.code === "204") delete entry.requestBody;
    }
  }

  const extensionSpecs = [
    {
      path: "/digest/negotiate",
      headers: ["Content-Digest", "Repr-Digest", "Vary"],
      media: ["text/plain"],
    },
    {
      path: "/cache/targeted",
      headers: ["Cache-Control", "CDN-Cache-Control"],
      media: ["application/json"],
    },
    { path: "/priority", headers: ["Priority"], media: ["application/json"] },
    {
      path: "/links/linkset",
      headers: [],
      media: ["application/linkset+json", "application/linkset"],
    },
    { path: "/patch/merge", headers: ["Accept-Patch"], media: ["application/json"] },
  ];
  for (const fixture of extensionSpecs) {
    const methods = paths[fixture.path];
    if (!methods) continue;
    for (const method of ["get", "head", "patch"]) {
      const entry = methods[method] as Record<string, unknown> | undefined;
      if (!entry) continue;
      const headers = Object.fromEntries(
        fixture.headers.map((name) => [name, { schema: { type: "string" } }]),
      );
      const content = Object.fromEntries(
        fixture.media.map((media) => [
          media,
          {
            schema:
              media === "application/json"
                ? {}
                : { type: media.endsWith("+json") ? "object" : "string" },
          },
        ]),
      );
      entry.responses = {
        "200": {
          description: "Fixture response",
          headers,
          ...(method === "head" ? {} : { content }),
        },
        "400": { description: "Invalid input" },
        "405": {
          description: "Method not allowed",
          headers: { Allow: { schema: { type: "string" } } },
        },
        ...(method === "patch"
          ? {
              "413": { description: "Content too large" },
              "415": { description: "Unsupported media type", headers },
              "422": { description: "Nesting limit exceeded" },
            }
          : {}),
      };
      if (method === "patch") {
        entry.requestBody = {
          required: true,
          content: { "application/merge-patch+json": { schema: {} } },
        };
        entry.parameters = [];
      }
    }
    if (fixture.path === "/patch/merge") {
      const options = methods.options as Record<string, unknown>;
      options.parameters = [];
      options.responses = {
        "204": {
          description: "Supported methods and patch media type",
          headers: {
            Allow: { schema: { type: "string" } },
            "Accept-Patch": { schema: { type: "string" } },
          },
        },
      };
    }
  }

  const advanced = [
    {
      path: "/signature/sign",
      methods: ["post"],
      media: "application/json",
      fields: [],
      request: ["text/plain", "application/octet-stream"],
      errors: ["413"],
    },
    {
      path: "/signature/verify",
      methods: ["post"],
      media: "application/json",
      fields: [],
      request: ["text/plain", "application/octet-stream"],
      errors: ["413", "422"],
    },
    {
      path: "/bhttp/encode",
      methods: ["get", "head"],
      media: "message/bhttp",
      fields: [],
      request: [],
      errors: [],
    },
    {
      path: "/bhttp/decode",
      methods: ["post"],
      media: "application/json",
      fields: [],
      request: ["message/bhttp", "text/plain"],
      errors: ["413", "415"],
    },
    {
      path: "/compression/dictionary",
      methods: ["get", "head"],
      media: "text/plain",
      fields: ["Use-As-Dictionary"],
      request: [],
      errors: [],
    },
    {
      path: "/compression/dcb",
      methods: ["get", "head"],
      media: "text/plain",
      fields: ["Content-Encoding", "Vary", "Content-Length"],
      request: [],
      errors: ["406"],
    },
    {
      path: "/compression/dcz",
      methods: ["get", "head"],
      media: "text/plain",
      fields: ["Content-Encoding", "Vary", "Content-Length"],
      request: [],
      errors: ["406"],
    },
    {
      path: "/auth/concealed",
      methods: ["post"],
      media: "application/json",
      fields: [],
      request: ["application/json"],
      errors: ["413", "415", "422"],
    },
  ];
  for (const fixture of advanced) {
    for (const method of fixture.methods) {
      const operation = paths[fixture.path]?.[method] as Record<string, unknown> | undefined;
      if (!operation) continue;
      const schemaFor = (media: string) =>
        media === "application/json"
          ? { schema: { type: "object" } }
          : media === "text/plain"
            ? { schema: { type: "string" } }
            : binary;
      operation.responses = {
        "200": {
          description: "Fixture response",
          headers: Object.fromEntries(
            fixture.fields.map((name) => [name, { schema: { type: "string" } }]),
          ),
          ...(method === "head" ? {} : { content: { [fixture.media]: schemaFor(fixture.media) } }),
        },
        "400": { description: "Invalid or unsupported input" },
        ...Object.fromEntries(
          fixture.errors.map((code) => [code, { description: "Fixture validation failure" }]),
        ),
      };
      if (fixture.request.length)
        operation.requestBody = {
          required: fixture.path !== "/signature/sign" && fixture.path !== "/signature/verify",
          content: Object.fromEntries(fixture.request.map((media) => [media, schemaFor(media)])),
        };
    }
  }

  const extraFixtures = [
    {
      path: "/patch/json",
      methods: ["patch"],
      fields: ["Accept-Patch"],
      request: "application/json-patch+json",
      errors: ["409", "413", "415", "422"],
    },
    {
      path: "/structured-fields/parse",
      methods: ["post"],
      fields: [],
      request: "text/plain",
      errors: ["413", "415"],
    },
    {
      path: "/cache/immutable/{version}",
      methods: ["get", "head"],
      fields: ["Cache-Control"],
      request: "",
      errors: [],
    },
    {
      path: "/cache/stale",
      methods: ["get", "head"],
      fields: ["Cache-Control"],
      request: "",
      errors: [],
    },
    {
      path: "/client-hints",
      methods: ["get", "head"],
      fields: ["Accept-CH", "Vary", "Cache-Control"],
      request: "",
      errors: [],
    },
  ];
  for (const fixture of extraFixtures) {
    const methods = paths[fixture.path];
    if (!methods) continue;
    for (const method of fixture.methods) {
      const entry = methods[method] as Record<string, unknown>;
      entry.responses = {
        "200": {
          description: "Fixture response",
          headers: Object.fromEntries(
            fixture.fields.map((name) => [name, { schema: { type: "string" } }]),
          ),
          ...(method === "head" ? {} : { content: { "application/json": { schema: {} } } }),
        },
        "400": { description: "Invalid input" },
        "405": { description: "Method not allowed" },
        ...Object.fromEntries(
          fixture.errors.map((code) => [code, { description: "Fixture validation failure" }]),
        ),
      };
      if (fixture.request)
        entry.requestBody = {
          required: true,
          content: {
            [fixture.request]: {
              schema:
                fixture.request === "text/plain"
                  ? { type: "string" }
                  : { type: "array", items: { type: "object" } },
            },
          },
        };
      if (method === "patch") entry.parameters = [];
    }
    if (fixture.path === "/patch/json") {
      const options = methods.options as Record<string, unknown>;
      options.parameters = [];
      options.responses = {
        "204": {
          description: "Supported methods and patch media type",
          headers: {
            Allow: { schema: { type: "string" } },
            "Accept-Patch": { schema: { type: "string" } },
          },
        },
      };
    }
  }

  const transport = [
    { path: "/proxy/alias", fields: ["Proxy-Status"] },
    { path: "/early-data", fields: ["Vary"] },
    { path: "/alt-svc", fields: ["Alt-Svc"] },
  ];
  for (const fixture of transport)
    for (const method of ["get", "head"]) {
      const entry = paths[fixture.path]?.[method] as Record<string, unknown> | undefined;
      if (!entry) continue;
      entry.responses = {
        "200": {
          description: "Fixture response",
          headers: Object.fromEntries(
            fixture.fields.map((name) => [name, { schema: { type: "string" } }]),
          ),
          ...(method === "head"
            ? {}
            : { content: { "application/json": { schema: { type: "object" } } } }),
        },
        "400": { description: "Invalid fixture parameters" },
        ...(fixture.path === "/early-data"
          ? {
              "425": {
                description: "Too Early",
                headers: { "Cache-Control": { schema: { type: "string" } } },
                ...(method === "head"
                  ? {}
                  : { content: { "application/problem+json": { schema: { type: "object" } } } }),
              },
            }
          : {}),
      };
    }
  const serialize = paths["/structured-fields/serialize"]?.post as
    Record<string, unknown> | undefined;
  if (serialize) {
    serialize.requestBody = { required: true, content: { "application/json": { schema: {} } } };
    serialize.responses = {
      "200": {
        description: "Serialized field",
        content: { "text/plain": { schema: { type: "string" } } },
      },
      "400": { description: "Invalid typed field" },
      "413": { description: "Input too large" },
      "415": { description: "Unsupported media type" },
    };
  }
  const customBhttp = paths["/bhttp/encode"]?.post as Record<string, unknown> | undefined;
  if (customBhttp) {
    customBhttp.requestBody = {
      required: true,
      content: { "application/json": { schema: { type: "object" } } },
    };
    customBhttp.responses = {
      "200": { description: "Encoded Binary HTTP message", content: { "message/bhttp": binary } },
      "400": { description: "Invalid custom message" },
      "413": { description: "Content too large" },
      "415": { description: "Unsupported media type" },
    };
  }
  for (const method of ["get", "head"]) {
    const entry = paths["/stream/json-seq/{n}"]?.[method] as Record<string, unknown> | undefined;
    if (entry)
      entry.responses = {
        "200": {
          description: "JSON Text Sequence",
          ...(method === "head"
            ? {}
            : { content: { "application/json-seq": { schema: { type: "string" } } } }),
        },
        "400": { description: "Invalid count or delay" },
      };
  }
  const sequence = paths["/json-seq/parse"]?.post as Record<string, unknown> | undefined;
  if (sequence) {
    sequence.requestBody = {
      required: true,
      content: { "application/json-seq": { schema: { type: "string" } } },
    };
    sequence.responses = {
      "200": {
        description: "Records and error indices",
        content: { "application/json": { schema: { type: "object" } } },
      },
      "400": { description: "Invalid sequence prefix" },
      "413": { description: "Content or record limit exceeded" },
      "415": { description: "Unsupported media type" },
    };
  }
  const codecs = [
    { path: "/headers/forwarded", request: ["text/plain"], response: ["application/json"] },
    { path: "/headers/link", request: ["text/plain"], response: ["application/json"] },
    {
      path: "/cose/sign",
      request: ["application/octet-stream", "text/plain"],
      response: ["application/cose; cose-type=cose-sign1", "text/plain"],
    },
    {
      path: "/cose/verify",
      request: ["application/cose", "text/plain"],
      response: ["application/json"],
    },
    {
      path: "/jwe/encrypt",
      request: ["application/octet-stream", "text/plain"],
      response: ["application/jose"],
    },
    {
      path: "/jwe/decrypt",
      request: ["application/jose", "text/plain"],
      response: ["application/octet-stream"],
    },
    { path: "/jwk/thumbprint", request: ["application/json"], response: ["application/json"] },
    { path: "/jwk/thumbprint-uri", request: ["application/json"], response: ["application/json"] },
    {
      path: "/cbor-seq/parse",
      request: ["application/cbor-seq", "text/plain"],
      response: ["application/json"],
    },
    { path: "/cbor/encode", request: ["application/json"], response: ["application/cbor"] },
    {
      path: "/cbor/decode",
      request: ["application/cbor", "text/plain"],
      response: ["application/json"],
    },
    { path: "/json/canonicalize", request: ["application/json"], response: ["application/json"] },
    { path: "/uri-template/expand", request: ["application/json"], response: ["application/json"] },
    {
      path: "/jws/sign",
      request: ["application/octet-stream", "text/plain"],
      response: ["application/jose"],
    },
    {
      path: "/jws/verify",
      request: ["application/jose", "text/plain"],
      response: ["application/json"],
    },
    ...["base32", "base64url"].map((name) => ({
      path: "/encoding/" + name,
      request: ["application/octet-stream", "text/plain"],
      response: ["application/octet-stream", "text/plain"],
    })),
  ];
  for (const fixture of codecs) {
    const entry = paths[fixture.path]?.post as Record<string, unknown> | undefined;
    if (!entry) continue;
    const content = (media: string[]) =>
      Object.fromEntries(
        media.map((type) => [
          type,
          type === "application/json"
            ? { schema: {} }
            : type === "text/plain" || type === "application/jose"
              ? { schema: { type: "string" } }
              : binary,
        ]),
      );
    entry.requestBody = { required: true, content: content(fixture.request) };
    entry.responses = {
      "200": { description: "Codec result", content: content(fixture.response) },
      "400": { description: "Invalid input" },
      "413": { description: "Input too large" },
      "415": { description: "Unsupported media type" },
      ...(fixture.path === "/jws/verify" ||
      fixture.path === "/jwe/decrypt" ||
      fixture.path === "/cose/verify"
        ? { "422": { description: "Signature or authentication tag mismatch" } }
        : {}),
    };
  }
  for (const method of ["get", "head"]) {
    const entry = paths["/stream/cbor-seq/{n}"]?.[method] as Record<string, unknown> | undefined;
    if (entry)
      entry.responses = {
        "200": {
          description: "CBOR Sequence",
          ...(method === "head" ? {} : { content: { "application/cbor-seq": binary } }),
        },
        "400": { description: "Invalid count or delay" },
      };
  }
  for (const method of ["get", "head"]) {
    const language = paths["/negotiate/language"]?.[method] as Record<string, unknown> | undefined;
    if (language)
      language.responses = {
        "200": {
          description: "Negotiated language",
          headers: {
            "Content-Language": { schema: { type: "string" } },
            Vary: { schema: { type: "string" } },
          },
          ...(method === "head"
            ? {}
            : { content: { "application/json": { schema: { type: "object" } } } }),
        },
        "400": { description: "Malformed language field" },
        "406": { description: "No acceptable language" },
      };
    const conditional = paths["/conditional/resource"]?.[method] as
      Record<string, unknown> | undefined;
    if (conditional)
      conditional.responses = {
        "200": {
          description: "Fixed resource",
          headers: { ETag: { schema: { type: "string" } } },
          ...(method === "head"
            ? {}
            : { content: { "application/json": { schema: { type: "object" } } } }),
        },
        "304": { description: "Not modified" },
        "412": { description: "Precondition failed" },
      };
  }
  const put = paths["/conditional/resource"]?.put as Record<string, unknown> | undefined;
  if (put) {
    put.requestBody = {
      required: true,
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["title"],
            properties: { title: { type: "string", minLength: 1, maxLength: 256 } },
          },
        },
      },
    };
    put.responses = {
      "200": {
        description: "Stateless write proposal",
        content: { "application/json": { schema: { type: "object" } } },
      },
      "400": { description: "Invalid input" },
      "412": { description: "Precondition failed" },
      "413": { description: "Content too large" },
      "415": { description: "Unsupported media type" },
      "428": { description: "If-Match required" },
    };
  }
  return {
    openapi: "3.2.1",
    info: {
      title: "HTTPBin Workers",
      version: "0.1.0",
      description:
        "RFC-oriented HTTP fixtures including RFC 10008 QUERY, RFC 9457 Problem Details and RFC 9530 Digest Fields. Transport framing is controlled by Cloudflare Workers.",
    },
    servers: [{ url: origin }],
    components: {
      securitySchemes: {
        basicAuth: { type: "http", scheme: "basic" },
        bearerAuth: { type: "http", scheme: "bearer" },
        digestAuth: { type: "http", scheme: "digest" },
      },
    },
    tags: [...new Set(endpoints.map((entry) => entry.group))].map((name) => ({ name })),
    paths,
  };
}

export function swagger(origin: string) {
  const spec = openApi(origin);
  const paths: Record<string, Record<string, unknown>> = {};
  for (const [path, methods] of Object.entries(spec.paths)) {
    paths[path] = {};
    for (const [method, details] of Object.entries(methods)) {
      if (method === "query") continue; // Swagger 2.0 does not define a QUERY operation.
      const entry = details as {
        tags?: string[];
        summary?: string;
        description?: string;
        operationId?: string;
        parameters?: { name: string; in: string; description?: string; required?: boolean }[];
        responses: Record<
          string,
          {
            description: string;
            content?: Record<string, unknown>;
            headers?: Record<string, unknown>;
          }
        >;
      };
      paths[path][method] = {
        tags: entry.tags,
        summary: entry.summary,
        description: entry.description,
        operationId: entry.operationId,
        ...(entry.parameters
          ? {
              parameters: entry.parameters.map((param) => ({
                name: param.name,
                in: param.in,
                description: param.description,
                required: param.required,
                type: "string",
              })),
            }
          : {}),
        produces: [
          ...new Set(
            Object.values(entry.responses).flatMap((response) =>
              Object.keys(response.content ?? {}),
            ),
          ),
        ],
        responses: Object.fromEntries(
          Object.entries(entry.responses).map(([status, response]) => [
            status,
            {
              description: response.description,
              ...(response.headers
                ? {
                    headers: Object.fromEntries(
                      Object.keys(response.headers).map((name) => [name, { type: "string" }]),
                    ),
                  }
                : {}),
            },
          ]),
        ),
      };
    }
  }
  const url = new URL(origin);
  return {
    swagger: "2.0",
    info: spec.info,
    host: url.host,
    schemes: [url.protocol.replace(":", "")],
    basePath: "/",
    tags: spec.tags,
    paths,
  };
}
