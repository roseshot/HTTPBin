export type Method =
  "GET" | "HEAD" | "POST" | "PUT" | "PATCH" | "DELETE" | "OPTIONS" | "QUERY" | "ANY";
export type Group =
  | "HTTP Methods"
  | "Request Inspection"
  | "Authentication"
  | "Status Codes"
  | "Redirects"
  | "Cookies"
  | "Response Formats"
  | "Dynamic Data"
  | "Streaming"
  | "Caching"
  | "Images"
  | "Utilities";
export interface Endpoint {
  method: Method;
  path: string;
  group: Group;
  summary: string;
  description: string;
  example?: string;
  parameters?: {
    name: string;
    in: "path" | "query" | "header";
    description: string;
    required?: boolean;
    example?: string;
  }[];
}
const q = (name: string, description: string, example?: string) => ({
  name,
  in: "query" as const,
  description,
  ...(example === undefined ? {} : { example }),
});
const p = (name: string, description: string, example?: string) => ({
  name,
  in: "path" as const,
  required: true,
  description,
  ...(example === undefined ? {} : { example }),
});
export const endpoints: Endpoint[] = [
  {
    method: "POST",
    path: "/headers/forwarded",
    group: "Request Inspection",
    summary: "Parse Forwarded",
    description:
      "RFC 7239 bounded ASCII syntax inspection, quoted strings and extension parameters. Does not establish trusted client identity.",
  },
  {
    method: "POST",
    path: "/headers/link",
    group: "Request Inspection",
    summary: "Parse Link field",
    description:
      "RFC 8288 bounded ASCII link field syntax, raw URI references, repeated parameters and first rel. No URI resolution or requests.",
  },
  {
    method: "GET",
    path: "/negotiate/language",
    group: "Response Formats",
    summary: "Negotiate language",
    description:
      "RFC 9110 and 4647 basic language range matching with quality, specificity and explicit exclusion. Returns Content-Language and Vary, or 406.",
    parameters: [
      {
        name: "Accept-Language",
        in: "header",
        description: "Language preferences",
        example: "zh-CN, en;q=0.8",
      },
    ],
  },
  {
    method: "GET",
    path: "/conditional/resource",
    group: "Caching",
    summary: "Read conditional fixture",
    description:
      "Read the immutable sample resource and its strong ETag. Supports conditional GET and HEAD.",
  },
  {
    method: "PUT",
    path: "/conditional/resource",
    group: "HTTP Methods",
    summary: "Test conditional write",
    description:
      "RFC 6585 requires If-Match; RFC 9110 strong comparison and other applicable conditions. 428 if absent, 412 if false. Stateless proposal, never persists.",
    parameters: [
      {
        name: "If-Match",
        in: "header",
        description: "Strong fixture ETag or wildcard",
        example: '"conditional-v1"',
      },
    ],
  },
  {
    method: "POST",
    path: "/cose/sign",
    group: "Authentication",
    summary: "Sign COSE Sign1",
    description:
      "RFC 9052 and RFC 9864 tagged Sign1 with Ed25519 (-19), fixed protected header, public test key, embedded payload and empty external AAD. Binary or Base64 output.",
    parameters: [
      { name: "format", in: "query", description: "binary (default) or base64", example: "base64" },
    ],
  },
  {
    method: "POST",
    path: "/cose/verify",
    group: "Authentication",
    summary: "Verify COSE Sign1",
    description:
      "Verify fixed Ed25519 Sign1 binary or canonical Base64 input. Not authentication; 512 KiB payload limit.",
  },
  {
    method: "POST",
    path: "/jwe/encrypt",
    group: "Authentication",
    summary: "Encrypt compact JWE",
    description:
      "RFC 7516 dir/A256GCM, random 96-bit IV and public test key (bytes 0-31). Never send confidential data. Maximum 512 KiB plaintext.",
  },
  {
    method: "POST",
    path: "/jwe/decrypt",
    group: "Authentication",
    summary: "Decrypt compact JWE",
    description:
      "RFC 7516 verifies authentication tag and returns binary plaintext for the fixed dir/A256GCM test profile. Public key material; no real confidentiality.",
  },
  {
    method: "POST",
    path: "/jwk/thumbprint",
    group: "Authentication",
    summary: "JWK thumbprint",
    description:
      "RFC 7638 SHA-256 digest of required canonical public JWK members (RSA, EC, OKP). Private and symmetric keys rejected.",
  },
  {
    method: "POST",
    path: "/jwk/thumbprint-uri",
    group: "Authentication",
    summary: "JWK thumbprint URI",
    description: "RFC 9278 SHA-256 URN for a public JWK. No key ownership verification.",
  },
  {
    method: "GET",
    path: "/stream/cbor-seq/{n}",
    group: "Streaming",
    summary: "Stream CBOR Sequences",
    description:
      "RFC 8742 concatenated CBOR records, 1-100 records and at most 10 seconds total delay.",
    parameters: [
      { name: "n", in: "path", description: "1-100 records", example: "5", required: true },
      { name: "interval", in: "query", description: "0-1000 milliseconds", example: "0" },
    ],
  },
  {
    method: "POST",
    path: "/cbor-seq/parse",
    group: "Response Formats",
    summary: "Parse CBOR Sequences",
    description:
      "RFC 8742 decode up to 100 concatenated JSON-compatible CBOR items from application/cbor-seq or canonical base64 text; bounded buffer.",
  },
  {
    method: "POST",
    path: "/cbor/encode",
    group: "Response Formats",
    summary: "Encode CBOR",
    description:
      "RFC 8949 definite-length JSON-compatible subset; emits application/cbor. No tags or byte strings.",
  },
  {
    method: "POST",
    path: "/cbor/decode",
    group: "Response Formats",
    summary: "Decode CBOR",
    description:
      "RFC 8949 decode application/cbor or canonical base64 text. Finite floats, safe integers, text-key maps.",
  },
  {
    method: "POST",
    path: "/json/canonicalize",
    group: "Response Formats",
    summary: "Canonicalize JSON",
    description:
      "RFC 8785 I-JSON validation, duplicate detection, UTF-16 property sorting and ECMAScript serialization.",
  },
  {
    method: "POST",
    path: "/jws/sign",
    group: "Authentication",
    summary: "Sign compact JWS",
    description:
      "RFC 7515/7518 HS256 with public test-only key; signs exact request bytes. Not authentication.",
  },
  {
    method: "POST",
    path: "/jws/verify",
    group: "Authentication",
    summary: "Verify compact JWS",
    description: "RFC 7515 fixed HS256 protected header, verify compact JWS; no authentication.",
  },
  {
    method: "POST",
    path: "/uri-template/expand",
    group: "Response Formats",
    summary: "Expand URI Template",
    description:
      "RFC 6570 string scalars, lists and maps, eight operators, prefix and explode modifiers. No network access.",
  },
  {
    method: "POST",
    path: "/encoding/base32",
    group: "Response Formats",
    summary: "Base32 codec",
    description: "RFC 4648 canonical padded Base32; raw encode or text decode.",
    parameters: [{ name: "mode", in: "query", description: "encode or decode", example: "encode" }],
  },
  {
    method: "POST",
    path: "/encoding/base64url",
    group: "Response Formats",
    summary: "Base64url codec",
    description: "RFC 4648 unpadded canonical base64url profile; raw encode or text decode.",
    parameters: [{ name: "mode", in: "query", description: "encode or decode", example: "encode" }],
  },
  {
    method: "GET",
    path: "/compression/dcb",
    group: "Response Formats",
    summary: "Dictionary-compressed Brotli",
    description:
      "RFC 9842 real precompressed Shared Brotli frame. Fetch /compression/dictionary?coding=dcb first; HTTPS dictionary hash and Accept-Encoding negotiation, identity fallback.",
  },
  {
    method: "POST",
    path: "/bhttp/encode",
    group: "Response Formats",
    summary: "Encode custom Binary HTTP",
    description:
      "RFC 9292 encode bounded JSON message (decoder output shape), known or indeterminate framing. ASCII fields, optional informational sections, trailers and padding. No network forwarding.",
    parameters: [
      { name: "framing", in: "query", description: "known or indeterminate", example: "known" },
    ],
  },
  {
    method: "GET",
    path: "/stream/json-seq/{n}",
    group: "Streaming",
    summary: "Stream JSON Text Sequences",
    description:
      "RFC 7464 RS-prefixed UTF-8 JSON records with LF. Up to 100 records, maximum 10 seconds total delay.",
    parameters: [
      { name: "n", in: "path", description: "1-100 records", required: true, example: "5" },
      { name: "interval", in: "query", description: "0-1000 milliseconds", example: "0" },
    ],
  },
  {
    method: "POST",
    path: "/json-seq/parse",
    group: "Response Formats",
    summary: "Parse JSON Text Sequences",
    description:
      "RFC 7464 strict encoder-format records with recovery at the next RS; returns valid values and invalid record indices. Requires application/json-seq. Up to 100 records.",
  },
  {
    method: "GET",
    path: "/proxy/alias",
    group: "Utilities",
    summary: "Proxy next-hop aliases",
    description:
      "RFC 9532 synthetic DNS alias chain, empty and escaped-name examples. No DNS lookup or network forwarding.",
    parameters: [
      { name: "scenario", in: "query", description: "chain, none or escaped", example: "chain" },
    ],
  },
  {
    method: "GET",
    path: "/early-data",
    group: "Status Codes",
    summary: "Early Data rejection",
    description:
      "RFC 8470 returns 425 for Early-Data: 1 and 200 when absent. No TLS handshake inspection.",
  },
  {
    method: "GET",
    path: "/alt-svc",
    group: "Utilities",
    summary: "Alternative services",
    description:
      "RFC 7838 same-origin HTTPS h3 advertisement with ma=0, or explicit clear. No alternative service verification.",
    parameters: [
      { name: "mode", in: "query", description: "advertise or clear", example: "advertise" },
    ],
  },
  {
    method: "POST",
    path: "/structured-fields/serialize",
    group: "Response Formats",
    summary: "Serialize Structured Fields",
    description:
      "RFC 9651 typed JSON Item/List/Dictionary as returned by /structured-fields/parse (use its parsed member). All eight bare types; decimals must already have at most three fractional digits.",
    parameters: [
      { name: "kind", in: "query", description: "item, list or dictionary", example: "dictionary" },
    ],
  },
  {
    method: "PATCH",
    path: "/patch/json",
    group: "HTTP Methods",
    summary: "Apply JSON Patch",
    description:
      "RFC 6902 and 6901 ordered add, remove, replace, move, copy and test on a fresh fixture. Max 128 operations, 1 MiB and 64 levels. Whole-document removal excluded.",
    parameters: [
      {
        name: "Content-Type",
        in: "header",
        description: "JSON Patch media type",
        example: "application/json-patch+json",
      },
    ],
  },
  {
    method: "POST",
    path: "/structured-fields/parse",
    group: "Response Formats",
    summary: "Parse Structured Fields",
    description:
      "RFC 9651 parse-only Item, List and Dictionary, including eight bare types, parameters and inner lists. Typed JSON result; ASCII input up to 8192 bytes.",
    parameters: [
      { name: "kind", in: "query", description: "item, list or dictionary", example: "dictionary" },
    ],
  },
  {
    method: "GET",
    path: "/cache/immutable/{version}",
    group: "Caching",
    summary: "Immutable cache fixture",
    description: "RFC 8246 versioned stable representation, immutable freshness directive.",
    parameters: [
      {
        name: "version",
        in: "path",
        description: "Version identifier",
        required: true,
        example: "v1",
      },
      { name: "max_age", in: "query", description: "0-31536000 seconds", example: "86400" },
    ],
  },
  {
    method: "GET",
    path: "/cache/stale",
    group: "Caching",
    summary: "Stale cache directives",
    description:
      "RFC 5861 stale-while-revalidate and stale-if-error policy. No actual cache storage or stale serving.",
    parameters: [
      { name: "max_age", in: "query", description: "Freshness (seconds)", example: "60" },
      { name: "swr", in: "query", description: "Stale while revalidate (seconds)", example: "30" },
      { name: "sie", in: "query", description: "Stale if error (seconds)", example: "300" },
    ],
  },
  {
    method: "GET",
    path: "/client-hints",
    group: "Request Inspection",
    summary: "HTTP Client Hints",
    description:
      "RFC 8942 HTTPS Accept-CH and Vary for Sec-CH-UA-Mobile; selects a compact or standard fixture response. No storage or high-entropy hint collection.",
  },
  {
    method: "POST",
    path: "/signature/sign",
    group: "Authentication",
    summary: "Generate HTTP Message Signature",
    description:
      "RFC 9421 HMAC-SHA256 or Ed25519 fixture signs supplied content for POST /signature/verify with public test keys. Not authentication.",
    parameters: [
      { name: "alg", in: "query", description: "hmac-sha256 or ed25519", example: "hmac-sha256" },
    ],
  },
  {
    method: "POST",
    path: "/signature/verify",
    group: "Authentication",
    summary: "Verify HTTP Message Signature",
    description:
      "RFC 9421 fixed component profile, checks actual SHA-256 content and HMAC signature. No identity, replay or key management.",
    parameters: [
      {
        name: "Content-Digest",
        in: "header",
        description: "SHA-256 digest of sample hello",
        example: "sha-256=:LPJNul+wow4m6DsqxbninhsWHlwfp0JecwQzYpOLmCQ=:",
      },
      {
        name: "Signature-Input",
        in: "header",
        description: "Fixed signature profile",
        example: 'sig1=("@method" "@path" "content-digest");keyid="httpbin-demo";alg="hmac-sha256"',
      },
      {
        name: "Signature",
        in: "header",
        description: "Sample HMAC signature",
        example: "sig1=:LcqjrtKW/oorT5USTPt3JScJ0U1RbDK8iisLvTmKOzo=:",
      },
    ],
  },
  {
    method: "GET",
    path: "/bhttp/encode",
    group: "Response Formats",
    summary: "Encode Binary HTTP",
    description:
      "RFC 9292 known- or indeterminate-length request or response fixture, message/bhttp. No forwarding.",
    parameters: [
      { name: "kind", in: "query", description: "request or response", example: "request" },
      { name: "framing", in: "query", description: "known or indeterminate", example: "known" },
    ],
  },
  {
    method: "POST",
    path: "/bhttp/decode",
    group: "Response Formats",
    summary: "Decode Binary HTTP",
    description:
      "RFC 9292 bounded known- and indeterminate-length request/response decoder. Accepts message/bhttp or canonical base64 text/plain. ASCII fields only; no forwarding.",
  },
  {
    method: "GET",
    path: "/compression/dictionary",
    group: "Response Formats",
    summary: "Compression dictionary",
    description: "RFC 9842 fixed raw dictionary with Use-As-Dictionary over HTTPS.",
    parameters: [{ name: "coding", in: "query", description: "dcz or dcb", example: "dcz" }],
  },
  {
    method: "GET",
    path: "/compression/dcz",
    group: "Response Formats",
    summary: "Dictionary-compressed Zstandard",
    description:
      "RFC 9842 real precompressed dcz fixture with dictionary hash and coding negotiation; identity fallback. HTTPS only for dcz. Browser controls coding headers.",
  },
  {
    method: "POST",
    path: "/auth/concealed",
    group: "Authentication",
    summary: "Offline Concealed signature verification",
    description:
      "RFC 9729 Ed25519 proof verification with caller-supplied synthetic TLS exporter bytes. Does not authenticate a connection or implement Concealed authorization.",
  },
  {
    method: "GET",
    path: "/digest/negotiate",
    group: "Response Formats",
    summary: "Negotiate digest algorithms",
    description:
      "RFC 9530 independent Want-Content-Digest and Want-Repr-Digest integer preferences. SHA-256 and SHA-512, highest positive weight wins; SHA-256 breaks ties. Unsupported or zero-weight algorithms are omitted.",
    parameters: [
      {
        name: "Want-Content-Digest",
        in: "header",
        description: "Algorithm weights (0-10)",
        example: "sha-256=4, sha-512=10",
      },
      {
        name: "Want-Repr-Digest",
        in: "header",
        description: "Representation digest preferences",
        example: "sha-256=10",
      },
    ],
  },
  {
    method: "GET",
    path: "/cache/targeted",
    group: "Caching",
    summary: "Targeted cache control",
    description:
      "RFC 9213 CDN-Cache-Control alongside browser and shared-cache lifetime directives. Stable representation; actual caching is runtime controlled.",
    example: "/cache/targeted?browser=60&shared=120&cdn=600",
    parameters: [
      q("browser", "Browser lifetime (0-86400 seconds)", "60"),
      q("shared", "Shared cache lifetime (0-86400 seconds)", "120"),
      q("cdn", "CDN lifetime (0-86400 seconds)", "600"),
    ],
  },
  {
    method: "GET",
    path: "/priority",
    group: "Utilities",
    summary: "HTTP Priority signal",
    description:
      "RFC 9218 Priority response field with urgency and incremental parameters. Does not control HTTP/2 or HTTP/3 scheduling.",
    example: "/priority?u=1&i=1",
    parameters: [
      q("u", "Urgency (0-7, default 3)", "1"),
      q("i", "Incremental (0 or 1, default 0)", "1"),
    ],
  },
  {
    method: "GET",
    path: "/links/linkset",
    group: "Utilities",
    summary: "Linkset representations",
    description:
      "RFC 9264 equivalent JSON and Link-field text serializations for pagination links.",
    example: "/links/linkset?page=2&format=json",
    parameters: [q("page", "Page index (1-100)", "2"), q("format", "json or text", "json")],
  },
  {
    method: "PATCH",
    path: "/patch/merge",
    group: "HTTP Methods",
    summary: "Apply JSON Merge Patch",
    description:
      "RFC 7396 applies application/merge-patch+json to a fresh sample document with title, author, tags and obsolete fields. Null removes members; arrays replace. No persistent changes.",
    parameters: [
      {
        name: "Content-Type",
        in: "header",
        description: "Required JSON Merge Patch media type",
        example: "application/merge-patch+json",
      },
    ],
  },
  {
    method: "GET",
    path: "/stream/incremental/{n}",
    group: "Streaming",
    summary: "Incremental forwarding",
    description:
      "RFC 10036 response-side Incremental: ?1 and timed NDJSON records. Intermediary behavior is runtime controlled; total delay is capped at 10 seconds.",
    example: "/stream/incremental/5?interval=100",
    parameters: [
      p("n", "Records (1-100)", "5"),
      q("interval", "Milliseconds between records (0-1000; default 100)", "100"),
    ],
  },
  {
    method: "GET",
    path: "/cache/groups/{group}",
    group: "Caching",
    summary: "HTTP Cache Groups",
    description:
      "RFC 9875 Cache-Groups with a cacheable fixed representation for the selected groups. Additional group query parameters may be repeated (up to 32 total).",
    example: "/cache/groups/demo?group=other",
    parameters: [
      p("group", "Group identifier (1-32 ASCII letters, digits, underscores or hyphens)", "demo"),
      q("group", "Optional additional group identifier", "other"),
    ],
  },
  {
    method: "POST",
    path: "/cache/groups/{group}/invalidate",
    group: "Caching",
    summary: "Cache group invalidation",
    description:
      "RFC 9875 Cache-Group-Invalidation on an unsafe method. Returns 204; no local storage or CDN purge is performed by the Worker.",
    example: "/cache/groups/demo/invalidate",
    parameters: [
      p("group", "Group identifier", "demo"),
      q("group", "Optional repeatable additional group identifier", "other"),
    ],
  },
  {
    method: "GET",
    path: "/.well-known/api-catalog",
    group: "Utilities",
    summary: "API catalog discovery",
    description:
      "RFC 9727 API catalog in RFC 9264 Linkset JSON, linking the OpenAPI description and human-readable documentation.",
  },
  {
    method: "GET",
    path: "/links/template",
    group: "Utilities",
    summary: "Templated Web Link",
    description:
      "RFC 9652 Link-Template structured response field with an RFC 6570 query template.",
  },
  {
    method: "GET",
    path: "/cache/status",
    group: "Caching",
    summary: "Simulate Cache-Status",
    description:
      "RFC 9211 synthetic hit, miss, or stale revalidation. Does not report real cache behavior.",
    example: "/cache/status?scenario=hit",
    parameters: [q("scenario", "hit (default), miss or stale", "hit")],
  },
  {
    method: "GET",
    path: "/proxy/status",
    group: "Utilities",
    summary: "Simulate Proxy-Status",
    description:
      "RFC 9209 synthetic intermediary success or DNS/connection failures (502 or 504). No network connection is made.",
    example: "/proxy/status?scenario=connection_timeout",
    parameters: [
      q(
        "scenario",
        "ok (default), dns_error, connection_refused or connection_timeout",
        "connection_timeout",
      ),
    ],
  },
  {
    method: "QUERY",
    path: "/query",
    group: "HTTP Methods",
    summary: "Safe, idempotent QUERY method",
    description:
      "RFC 10008 QUERY with a JSON request body and Accept-Query discovery. Requires Content-Type: application/json; the response is not cached.",
    example: "/query",
  },
  {
    method: "GET",
    path: "/digest/generate/{algorithm}",
    group: "Response Formats",
    summary: "Generate Content-Digest",
    description:
      "RFC 9530 SHA-256 or SHA-512 Content-Digest and Repr-Digest of a fixed response body.",
    example: "/digest/generate/sha-256",
    parameters: [p("algorithm", "sha-256 or sha-512", "sha-256")],
  },
  {
    method: "POST",
    path: "/digest/verify",
    group: "Response Formats",
    summary: "Verify Content-Digest",
    description:
      "Checks RFC 9530 Content-Digest against a request body (up to 1 MiB), returning 422 on mismatch.",
    parameters: [q("algorithm", "sha-256 or sha-512 (default sha-256)", "sha-256")],
  },
  {
    method: "POST",
    path: "/prefer",
    group: "Response Formats",
    summary: "Prefer minimal response",
    description:
      "RFC 7240: returns 204 for Prefer: return=minimal; otherwise a JSON representation with Preference-Applied.",
  },
  {
    method: "GET",
    path: "/download",
    group: "Response Formats",
    summary: "Download with UTF-8 filename",
    description:
      "RFC 6266 and RFC 8187 Content-Disposition attachment response with an encoded UTF-8 filename.",
    example: "/download?filename=hello.txt",
    parameters: [q("filename", "Suggested file name", "hello.txt")],
  },
  {
    method: "GET",
    path: "/deprecation",
    group: "Caching",
    summary: "Deprecation and Sunset",
    description:
      "RFC 9745 structured Deprecation date and RFC 8594 Sunset response field, with a successor Link.",
  },
  {
    method: "GET",
    path: "/links/header",
    group: "Utilities",
    summary: "Web Link relations",
    description:
      "RFC 8288 Link response field demonstrating next and previous pagination relations.",
    example: "/links/header?page=2",
    parameters: [q("page", "Page index (1-100)", "2")],
  },
  {
    method: "GET",
    path: "/structured-fields",
    group: "Response Formats",
    summary: "Structured field dictionary",
    description:
      "RFC 9651 Structured Fields Dictionary fixture with integer, Boolean, and Date items.",
  },
  {
    method: "GET",
    path: "/get",
    group: "HTTP Methods",
    summary: "Inspect a GET request",
    description: "Returns the query parameters, headers, origin, and request URL.",
    example: "/get?hello=world",
  },
  {
    method: "POST",
    path: "/post",
    group: "HTTP Methods",
    summary: "Inspect a POST request",
    description: "Echoes JSON, form values, uploaded files, and raw body data.",
  },
  {
    method: "PUT",
    path: "/put",
    group: "HTTP Methods",
    summary: "Inspect a PUT request",
    description: "Returns details of the submitted PUT request.",
  },
  {
    method: "PATCH",
    path: "/patch",
    group: "HTTP Methods",
    summary: "Inspect a PATCH request",
    description: "Returns details of the submitted PATCH request.",
  },
  {
    method: "DELETE",
    path: "/delete",
    group: "HTTP Methods",
    summary: "Inspect a DELETE request",
    description: "Returns details of the submitted DELETE request.",
  },
  {
    method: "ANY",
    path: "/anything",
    group: "HTTP Methods",
    summary: "Echo any HTTP method",
    description: "Accepts any HTTP method and echoes the full request. Subpaths are supported.",
    example: "/anything/demo",
  },
  {
    method: "ANY",
    path: "/anything/{path}",
    group: "HTTP Methods",
    summary: "Inspect a request on a nested path",
    description: "Echoes supported HTTP methods on nested paths.",
    parameters: [p("path", "Nested path segment", "demo")],
  },
  {
    method: "GET",
    path: "/ip",
    group: "Request Inspection",
    summary: "Inspect client IP",
    description: "Returns the client IP address as seen by Cloudflare.",
  },
  {
    method: "GET",
    path: "/headers",
    group: "Request Inspection",
    summary: "Inspect request headers",
    description: "Returns the headers received by the Worker.",
  },
  {
    method: "GET",
    path: "/user-agent",
    group: "Request Inspection",
    summary: "Inspect user agent",
    description: "Returns the User-Agent header.",
  },
  {
    method: "GET",
    path: "/basic-auth/{user}/{passwd}",
    group: "Authentication",
    summary: "HTTP Basic authentication",
    description: "Challenges Basic credentials and returns authentication status.",
    example: "/basic-auth/demo/secret",
    parameters: [
      p("user", "Expected username", "demo"),
      p("passwd", "Expected password", "secret"),
    ],
  },
  {
    method: "GET",
    path: "/hidden-basic-auth/{user}/{passwd}",
    group: "Authentication",
    summary: "Hidden Basic authentication",
    description: "Returns 404 rather than 401 for invalid credentials.",
    example: "/hidden-basic-auth/demo/secret",
    parameters: [
      p("user", "Expected username", "demo"),
      p("passwd", "Expected password", "secret"),
    ],
  },
  {
    method: "GET",
    path: "/digest-auth/{qop}/{user}/{passwd}",
    group: "Authentication",
    summary: "HTTP Digest authentication",
    description:
      "Challenges Digest credentials using SHA-256, a five-minute nonce, and the selected quality of protection. This is a test endpoint, not an authentication service.",
    example: "/digest-auth/auth/demo/secret",
    parameters: [
      p("qop", "Quality of protection: auth or auth-int", "auth"),
      p("user", "Expected username", "demo"),
      p("passwd", "Expected password", "secret"),
    ],
  },
  {
    method: "GET",
    path: "/digest-auth/{qop}/{user}/{passwd}/{algorithm}",
    group: "Authentication",
    summary: "Digest authentication algorithm",
    description: "Challenges HTTP Digest authentication using MD5 or SHA-256.",
    example: "/digest-auth/auth/demo/secret/SHA-256",
    parameters: [
      p("qop", "Quality of protection", "auth"),
      p("user", "Expected username", "demo"),
      p("passwd", "Expected password", "secret"),
      p("algorithm", "MD5 or SHA-256", "SHA-256"),
    ],
  },
  {
    method: "GET",
    path: "/bearer",
    group: "Authentication",
    summary: "Bearer authentication",
    description:
      "Tests RFC 6750 Bearer authorization syntax; accepts any nonempty token and does not authenticate identities.",
  },
  {
    method: "GET",
    path: "/retry-after/{seconds}",
    group: "Status Codes",
    summary: "Simulate a retryable response",
    description:
      "Returns 429 or 503 with Retry-After as delay-seconds or an HTTP-date (RFC 9110 and RFC 6585). Does not sleep or enforce a rate limit.",
    example: "/retry-after/5?status=429&format=seconds",
    parameters: [
      p("seconds", "Retry delay in seconds (0-86400)", "5"),
      q("status", "429 or 503 (default 503)", "429"),
      q("format", "seconds or date (default seconds)", "seconds"),
    ],
  },
  {
    method: "GET",
    path: "/status/{codes}",
    group: "Status Codes",
    summary: "Return a status code",
    description:
      "Returns an HTTP status without inventing a redirect target. Informational statuses are unavailable in Fetch. Weighted alternatives are supported.",
    example: "/status/418",
    parameters: [p("codes", "HTTP status code or weighted codes", "418")],
  },
  {
    method: "GET",
    path: "/response-headers",
    group: "Response Formats",
    summary: "Set response headers",
    description:
      "Overrides response headers with query parameters. Unsafe framing and content-encoding headers are ignored.",
    example: "/response-headers?X-Test=hello",
  },
  {
    method: "GET",
    path: "/redirect/{n}",
    group: "Redirects",
    summary: "Redirect N times",
    description: "Returns a series of HTTP 302 responses.",
    example: "/redirect/3",
    parameters: [p("n", "Number of redirects (max 20)", "3")],
  },
  {
    method: "GET",
    path: "/relative-redirect/{n}",
    group: "Redirects",
    summary: "Relative redirects",
    description: "Redirects using a relative Location header.",
    example: "/relative-redirect/2",
    parameters: [p("n", "Number of redirects", "2")],
  },
  {
    method: "GET",
    path: "/absolute-redirect/{n}",
    group: "Redirects",
    summary: "Absolute redirects",
    description: "Redirects using an absolute Location URL.",
    example: "/absolute-redirect/2",
    parameters: [p("n", "Number of redirects", "2")],
  },
  {
    method: "GET",
    path: "/redirect-to",
    group: "Redirects",
    summary: "Redirect to URL",
    description: "Returns an HTTP redirect to the supplied URL.",
    example: "/redirect-to?url=%2Fget",
    parameters: [
      q("url", "Destination URL", "/get"),
      q("status_code", "Redirect status (301, 302, 303, 307, or 308)", "302"),
    ],
  },
  {
    method: "GET",
    path: "/cookies",
    group: "Cookies",
    summary: "Read cookies",
    description: "Returns cookies sent in the request.",
  },
  {
    method: "GET",
    path: "/cookies/set",
    group: "Cookies",
    summary: "Set cookies",
    description: "Sets cookies from query parameters and redirects to /cookies.",
    example: "/cookies/set?theme=dark",
  },
  {
    method: "GET",
    path: "/cookies/delete",
    group: "Cookies",
    summary: "Delete cookies",
    description: "Expires cookies listed in the query parameters.",
    example: "/cookies/delete?theme",
  },
  {
    method: "GET",
    path: "/json",
    group: "Response Formats",
    summary: "Example JSON",
    description: "Returns a stable structured JSON example.",
  },
  {
    method: "GET",
    path: "/html",
    group: "Response Formats",
    summary: "Example HTML",
    description: "Returns an HTML document.",
  },
  {
    method: "GET",
    path: "/xml",
    group: "Response Formats",
    summary: "Example XML",
    description: "Returns an XML document.",
  },
  {
    method: "GET",
    path: "/encoding/utf8",
    group: "Response Formats",
    summary: "UTF-8 response",
    description: "Returns a UTF-8 text/plain sample.",
  },
  {
    method: "GET",
    path: "/gzip",
    group: "Response Formats",
    summary: "gzip encoded response",
    description:
      "Returns gzip-compressed JSON when permitted by Accept-Encoding and supported by the runtime.",
  },
  {
    method: "GET",
    path: "/deflate",
    group: "Response Formats",
    summary: "deflate encoded response",
    description:
      "Returns deflate-compressed JSON when permitted by Accept-Encoding and supported by the runtime.",
  },
  {
    method: "GET",
    path: "/brotli",
    group: "Response Formats",
    summary: "Brotli encoded response",
    description:
      "Returns Brotli output when permitted by Accept-Encoding and the runtime supports the encoder.",
  },
  {
    method: "GET",
    path: "/uuid",
    group: "Dynamic Data",
    summary: "Generate UUID",
    description:
      "Generates UUID versions 1, 3, 4, 5, 6, 7, or 8. Defaults to version 4. Versions 3 and 5 require namespace and name; version 8 uses SHA-256 when both are supplied, otherwise random bits.",
    parameters: [
      q("version", "UUID version (1, 3, 4, 5, 6, 7, or 8)", "7"),
      q("namespace", "UUID namespace: dns, url, oid, x500, or a UUID", "dns"),
      q("name", "Name for UUID versions 3, 5, or deterministic 8", "example.com"),
    ],
  },
  {
    method: "GET",
    path: "/uuid/{version}",
    group: "Dynamic Data",
    summary: "Generate versioned UUID",
    description:
      "Generates UUID version 1, 3, 4, 5, 6, 7, or 8. Versions 3 and 5 require namespace and name query parameters; version 8 uses SHA-256 when both are supplied.",
    example: "/uuid/7",
    parameters: [
      p("version", "UUID version (1, 3, 4, 5, 6, 7, or 8)", "7"),
      q("namespace", "UUID namespace for named versions", "dns"),
      q("name", "UTF-8 name for named versions", "example.com"),
    ],
  },
  {
    method: "GET",
    path: "/bytes/{n}",
    group: "Dynamic Data",
    summary: "Generate random bytes",
    description: "Returns up to 1 MiB of random bytes.",
    example: "/bytes/32",
    parameters: [
      p("n", "Number of bytes (max 1048576)", "32"),
      q("seed", "Optional deterministic seed"),
    ],
  },
  {
    method: "GET",
    path: "/base64/{value}",
    group: "Dynamic Data",
    summary: "Decode Base64",
    description: "Decodes Base64 and Base64URL data as octet-stream.",
    example: "/base64/aGVsbG8=",
    parameters: [p("value", "Base64 encoded value", "aGVsbG8=")],
  },
  {
    method: "GET",
    path: "/stream/{n}",
    group: "Streaming",
    summary: "Stream JSON lines",
    description: "Emits up to 100 application/x-ndjson records.",
    example: "/stream/10",
    parameters: [p("n", "Number of records (max 100)", "10")],
  },
  {
    method: "GET",
    path: "/stream-bytes/{n}",
    group: "Streaming",
    summary: "Stream random bytes",
    description: "Streams up to 1 MiB of random bytes. Seeded output is independent of chunk size.",
    example: "/stream-bytes/1024",
    parameters: [
      p("n", "Number of bytes (max 1048576)", "1024"),
      q("chunk_size", "Chunk size", "10240"),
      q("seed", "Optional deterministic seed", "demo"),
    ],
  },
  {
    method: "GET",
    path: "/drip",
    group: "Streaming",
    summary: "Drip response bytes",
    description: "Writes bytes incrementally after an optional delay.",
    example: "/drip?duration=2&numbytes=5",
    parameters: [
      q("duration", "Seconds spent streaming (max 10)", "2"),
      q("delay", "Initial delay in seconds (max 10)", "0"),
      q("numbytes", "Bytes emitted (max 100)", "5"),
      q("code", "HTTP status code", "200"),
    ],
  },
  {
    method: "GET",
    path: "/delay/{n}",
    group: "Streaming",
    summary: "Delay response",
    description: "Waits up to ten seconds before returning request details.",
    example: "/delay/2",
    parameters: [p("n", "Delay in seconds (max 10)", "2")],
  },
  {
    method: "GET",
    path: "/range/{n}",
    group: "Streaming",
    summary: "Byte range response",
    description:
      "Serves a deterministic byte pattern supporting single and multipart byte ranges, suffix ranges, If-Range, and conditional requests (up to eight ranges).",
    example: "/range/1024",
    parameters: [p("n", "Total number of bytes (max 1048576)", "1024")],
  },
  {
    method: "GET",
    path: "/cache",
    group: "Caching",
    summary: "Conditional caching",
    description:
      "Returns a stable cache test representation with ETag and Last-Modified validators, evaluated per RFC 9110.",
  },
  {
    method: "GET",
    path: "/cache/{n}",
    group: "Caching",
    summary: "Cache for N seconds",
    description:
      "Returns a stable JSON representation with a public Cache-Control max-age directive; does not cache request-specific headers.",
    example: "/cache/30",
    parameters: [p("n", "Cache duration in seconds", "30")],
  },
  {
    method: "GET",
    path: "/etag/{etag}",
    group: "Caching",
    summary: "ETag validation",
    description:
      "Evaluates strong If-Match and weak If-None-Match comparison for conditional requests.",
    example: "/etag/demo",
    parameters: [p("etag", "Entity tag", "demo")],
  },
  {
    method: "GET",
    path: "/image",
    group: "Images",
    summary: "Negotiated image",
    description:
      "Negotiates an image representation using Accept quality and specificity; responds 406 when unacceptable.",
  },
  {
    method: "GET",
    path: "/image/svg",
    group: "Images",
    summary: "SVG image",
    description: "Returns an SVG image.",
  },
  {
    method: "GET",
    path: "/image/png",
    group: "Images",
    summary: "PNG image",
    description: "Returns a PNG image.",
  },
  {
    method: "GET",
    path: "/image/jpeg",
    group: "Images",
    summary: "JPEG image",
    description: "Returns a JPEG image.",
  },
  {
    method: "GET",
    path: "/image/webp",
    group: "Images",
    summary: "WebP image",
    description: "Returns a WebP image.",
  },
  {
    method: "GET",
    path: "/image/gif",
    group: "Images",
    summary: "GIF image",
    description: "Returns a GIF image.",
  },
  {
    method: "GET",
    path: "/image/avif",
    group: "Images",
    summary: "AVIF image",
    description: "Returns an AVIF image.",
  },
  {
    method: "GET",
    path: "/image/bmp",
    group: "Images",
    summary: "BMP image",
    description: "Returns a BMP image.",
  },
  {
    method: "GET",
    path: "/image/ico",
    group: "Images",
    summary: "ICO image",
    description: "Returns an ICO image.",
  },
  {
    method: "GET",
    path: "/links/{n}",
    group: "Utilities",
    summary: "HTML links",
    description: "Returns an HTML page with a set of internal links.",
    example: "/links/5",
    parameters: [p("n", "Number of links (max 100)", "5")],
  },
  {
    method: "GET",
    path: "/forms/post",
    group: "Utilities",
    summary: "HTML form",
    description: "Returns an HTML form that posts to /post.",
  },
  {
    method: "GET",
    path: "/robots.txt",
    group: "Utilities",
    summary: "Robots policy",
    description: "Returns robots.txt.",
  },
  {
    method: "GET",
    path: "/deny",
    group: "Utilities",
    summary: "Permission denied example",
    description: "Returns a simple access denied message.",
  },
];
export const groups: Group[] = [...new Set(endpoints.map((endpoint) => endpoint.group))];
