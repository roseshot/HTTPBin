# HTTP Semantics Contract

HTTPBin Workers is an HTTP test fixture and request inspector, not a byte-for-byte clone of another HTTP service. RFC semantics take precedence over historical endpoint behavior. This document records the normative basis and the deliberate limits of the Cloudflare Workers Fetch runtime.

## Standards

The live site's `/standards` page distinguishes implemented feature subsets, demonstrations, and runtime-controlled behavior. These classifications do not certify full conformance to entire RFCs.

| Feature | Reference | Behavior |
| --- | --- | --- |
| Methods, status, headers, redirects, content types | RFC 9110 | GET/HEAD metadata, OPTIONS Allow, contentless statuses, and explicit redirect Location behavior |
| Preconditions | RFC 9110, Section 13 | If-Match and If-None-Match entity-tag comparison, HTTP date validators, and evaluation precedence |
| Byte ranges | RFC 9110, Section 14 | Single byte ranges, suffixes, 206, 416, Content-Range, and If-Range |
| Caching | RFC 9111 | Cacheable fixtures have stable representations; request inspection is non-cacheable |
| Basic authentication | RFC 7617 | Case-insensitive Basic scheme and UTF-8 credential decoding |
| Digest authentication | RFC 7616 | SHA-256 by default, MD5 when explicitly selected, expiring nonce and nonce-count checks |
| Bearer syntax | RFC 6750 | Demonstrates the Authorization scheme, not token verification |
| Content negotiation | RFC 9110, Section 12 | Accept/Accept-Encoding quality weights, Vary, and 406 when requested representations are unavailable |
| Cookies | RFC 6265 | Cookie-name validation and Secure attributes when HTTPS is used |
| API descriptions | OpenAPI 3.1 | Explicit method/response descriptions and HTTP authentication schemes |

## Modern HTTP extensions

The service exposes focused test fixtures for recently standardized behavior:

| RFC | Fixture | Scope |
| --- | --- | --- |
| RFC 9457 | HTTP errors | Errors use `application/problem+json` with `type`, `title`, `status`, and `detail`. Known resources reject unsupported methods with 405 and `Allow` (RFC 9110). |
| RFC 10008 | `QUERY /query` | Safe, idempotent JSON query fixture with `Accept-Query`; unsupported media types return 415. This fixture is intentionally `no-store`; it is not a general query engine. |
| RFC 9530 | `/digest/generate/{algorithm}`, `POST /digest/verify` | SHA-256 and SHA-512 `Content-Digest` and `Repr-Digest` generation, bounded request-content verification. Digests protect bytes, not identity. |
| RFC 9651 | `/structured-fields` | Structured Fields demonstration and the Byte Sequence Dictionary subset required for digest fields; no general-purpose parser is claimed. |
| RFC 7240 | `POST /prefer` | `Prefer: return=minimal` and `Preference-Applied`. |
| RFC 6266 / 8187 | `/download` | `Content-Disposition` attachment with UTF-8 `filename*`. |
| RFC 9745 / 8594 | `/deprecation` | Structured `Deprecation` date, `Sunset` HTTP date, and successor link. |
| RFC 8288 | `/links/header` | Typed `Link` response fields with next/prev pagination relations. |
| RFC 10036 | `GET /stream/incremental/{n}` | Response-side Incremental Boolean and bounded timed NDJSON; intermediaries may ignore the signal. No bidirectional forwarding guarantee. |
| RFC 9875 | `GET /cache/groups/{group}`, `POST /cache/groups/{group}/invalidate` | Structured string lists of up to 32 group identifiers (additional repeatable group query parameters). Invalidation signals are not local cache purges. |
| RFC 9727 / 9264 | `GET /.well-known/api-catalog` | Linkset JSON with profile and absolute links to OpenAPI and human documentation. |
| RFC 9652 | `GET /links/template` | Structured URI-template link to pagination. |
| RFC 9211 | `GET /cache/status` | Synthetic hit, miss and stale revalidation scenarios; no real cache telemetry. |
| RFC 9209 | `GET /proxy/status` | Synthetic success, DNS failure, connection refusal and timeout; no outbound fetch. |

| RFC 9530 | `GET /digest/negotiate` | Independent integer preference dictionaries (0-10), SHA-256/512, SHA-256 tie-break. Absent fields are omitted except default Content-Digest if both absent. Unsupported and zero-weight algorithms are omitted. No dictionary parameters accepted. |
| RFC 9213 | `GET /cache/targeted` | Browser, shared-cache and CDN max-age directives; actual CDN behavior is outside this service. |
| RFC 9218 | `GET /priority` | Origin Priority response field; no control of HTTP transport scheduling. |
| RFC 9264 | `GET /links/linkset` | JSON and text Linkset formats, absolute anchor and bounded next/prev links. |
| RFC 7396 / 5789 | `PATCH /patch/merge` | Applies a JSON Merge Patch to a fresh fixture document, no storage. Accept-Patch discovery on OPTIONS, 1 MiB input and 64-level nesting limit. |

| RFC 9421 | `POST /signature/sign`, `POST /signature/verify` | Fixed HMAC-SHA256 profile covering method, path and actual content digest. Public test key; no identity or replay protection. |
| RFC 9292 | `GET /bhttp/encode`, `POST /bhttp/decode` | Known- and indeterminate-length request/response fixtures; bounded ASCII field decoder with informational sections, trailers and zero padding. Never forwards messages. |
| RFC 9842 | `GET /compression/dictionary`, `GET /compression/dcz` | HTTPS dictionary advertisement and real precompressed raw-dictionary Zstandard frame, SHA-256 matching, explicit coding negotiation and identity fallback. Supports fixed DCB and DCZ frames; no dynamic encoder. |
| RFC 9729 | `POST /auth/concealed` | Offline Ed25519 signature verification over synthetic 48-byte exporter output. No TLS connection binding or authentication. |

| RFC 6902 / 6901 | `PATCH /patch/json` | Six ordered JSON Patch operations and JSON Pointer escaping; fresh sample document, 128 operations, 1 MiB output, 64 levels. Whole-document removal is excluded. |
| RFC 9651 | `POST /structured-fields/parse` | Typed JSON inspection of Item, List and Dictionary, including date and display string. 8192 ASCII bytes; no full conformance claim. |
| RFC 8246 | `GET /cache/immutable/{version}` | Stable versioned response and bounded immutable lifetime. |
| RFC 5861 | `GET /cache/stale` | Stale-while-revalidate and stale-if-error directives; no intermediary cache is implemented. |
| RFC 8942 | `GET /client-hints` | HTTPS Accept-CH and Vary for low-entropy Sec-CH-UA-Mobile; no storage or high-entropy collection. |

| RFC 9532 | `GET /proxy/alias` | Synthetic next-hop alias lists with percent-encoded special characters; no DNS lookup. |
| RFC 8470 | `GET /early-data` | 425 for Early-Data: 1; no TLS handshake inspection. |
| RFC 7838 | `GET /alt-svc` | HTTPS same-origin alternative with ma=0, or explicit clear. No alternative service verification. |
| RFC 9651 | `POST /structured-fields/serialize` | Serialize the parsed typed JSON value to ASCII. Decimal input must have at most three fractional digits; empty list/dictionary yields empty text (omit the field when sending). |
| RFC 9292 | `GET /bhttp/encode?framing=indeterminate` | Indeterminate-length framing, chunk concatenation and zero terminators in the decoder. |

| RFC 9842 | `GET /compression/dcb` | Shared Brotli prefix-dictionary frame, independently decompressed using Brotli 1.2.0. Fetch `/compression/dictionary?coding=dcb` for matching advertisement. |
| RFC 9421 | `POST /signature/sign?alg=ed25519` | Ed25519 fixed component profile, verifies through the existing signature endpoint. Private key is public test material. |
| RFC 9292 | `POST /bhttp/encode` | Custom JSON message input using decoder shape; both framing modes, bounded ASCII fields, informational sections and trailers. No forwarding. |
| RFC 7464 | `GET /stream/json-seq/{n}`, `POST /json-seq/parse` | RS/JSON/LF records, recovery at next RS; parser requires LF and caps records at 100 and bytes at 1 MiB. |

| RFC 8949 | `POST /cbor/encode`, `POST /cbor/decode` | Definite-length JSON-compatible CBOR; text-key maps, safe integers and finite floats. No tags, byte strings or deterministic encoding claim. |
| RFC 8785 | `POST /json/canonicalize` | Exact canonical UTF-8 JSON, duplicate-name rejection, UTF-16 key sorting and IEEE 754 numbers. |
| RFC 7515 / 7518 | `POST /jws/sign`, `POST /jws/verify` | Compact HS256, fixed protected header and public 33-byte ASCII test key `httpbin-public-jws-test-key-00000`; not authentication. |
| RFC 6570 | `POST /uri-template/expand` | String scalars, lists and maps, all eight operators, prefix and explode modifiers. Returns text in JSON, never fetches the result. |
| RFC 4648 | `POST /encoding/base32`, `POST /encoding/base64url` | Canonical padded Base32 and unpadded base64url. Raw bytes in encode mode, encoded text in decode mode. |

| RFC 7516 / 7518 | `POST /jwe/encrypt`, `POST /jwe/decrypt` | Compact dir/A256GCM, random 96-bit IV and 128-bit tag, public test key consisting of bytes 0 through 31. Never submit confidential data. |
| RFC 7638 / 8037 | `POST /jwk/thumbprint` | SHA-256 over required canonical public RSA, EC and OKP members; rejects private and symmetric keys. No cryptographic key validity or ownership checks. |
| RFC 9278 | `POST /jwk/thumbprint-uri` | SHA-256 URN for the public JWK. |
| RFC 8742 | `GET /stream/cbor-seq/{n}`, `POST /cbor-seq/parse` | Concatenated CBOR items using the existing bounded JSON-compatible CBOR profile. Decoder accepts at most 100 items and rejects a truncated final item. |

| RFC 9052 / 9864 | `POST /cose/sign`, `POST /cose/verify` | Tagged COSE Sign1 with Ed25519 (-19), fixed protected algorithm, empty unprotected map, embedded payload, empty external AAD. Public test key; no real identity verification. Binary or Base64 output. |

| RFC 7239 | `POST /headers/forwarded` | Bounded ASCII Forwarded parsing, quoted pairs and extension parameters; not trusted routing information. |
| RFC 8288 | `POST /headers/link` | ASCII Link field inspection, raw URI references and ordered parameters. No dereferencing or full URI validation. |
| RFC 9110 / 4647 | `GET /negotiate/language` | Basic language matching, most specific range supplies quality, q=0 excludes; ties use specificity, field order and fixed server order. Returns 406 if no fixture matches. |
| RFC 6585 / 9110 | `GET /conditional/resource`, `PUT /conditional/resource` | Fixed strong ETag and required If-Match for a stateless JSON title update proposal. 428 if absent, 412 on failed precondition; no durable write. |

The OpenAPI description uses **OpenAPI 3.2.1**, which can express `QUERY`. The Swagger 2.0 compatibility output omits `QUERY` because Swagger 2.0 does not define this method. Support for the QUERY method at the browser and edge may vary; direct HTTP client tests are recommended.

## Resource behavior

- Incremental streams use 1-100 records, 0-1000 ms spacing and at most ten seconds of configured delay. HEAD does not start streaming.

- `/get`, `/post`, `/put`, `/patch`, `/delete`, and `/anything` inspect requests without persisting them. Payloads and headers may contain secrets; avoid sending real credentials.
- `HEAD` produces the corresponding GET representation metadata without a response body. `OPTIONS` returns a resource-specific `Allow` header for known API paths.
- `/retry-after/{seconds}` returns a simulated 503 (default) or 429 response with `Retry-After` as delay-seconds (default) or an HTTP-date (`?status=429&format=date`), per RFC 9110 Section 10.2.3 and RFC 6585 Section 4. The delay is bounded to 0–86400 seconds; the Worker responds immediately and does not enforce rate limits. Errors and fixtures use Problem Details and `Cache-Control: no-store`.
- `/status/{codes}` selects a status without fabricating a Location header. 1xx statuses cannot be represented through the Workers Response API; requests for them return 501. Responses with 204, 205, or 304 do not contain content.
- `/response-headers` sets safe response fields. It refuses user-supplied framing and content-coding headers, because Fetch and the edge control those details.
- Redirect fixtures return 3xx Location fields but never fetch external destinations.
- Cookie examples validate names, encode values, and apply `Secure` over HTTPS. They are not a session-management service.
- `/image` negotiates by `Accept` and emits `Vary: Accept`; explicit format paths return their selected format. Compression fixtures use `Accept-Encoding` and `Vary: Accept-Encoding`.
- `/cache` and `/cache/{n}` emit fixed representations independent of Authorization or other request headers. `/etag/{etag}` is a fixed conditional-response fixture. In contrast, inspector and random-response endpoints use `Cache-Control: no-store`.
- `/range/{n}` supports single and multiple byte ranges, including suffixes and If-Range validation. Multiple satisfiable ranges produce `multipart/byteranges` (up to eight ranges, with an output cap); abusive ranges are ignored in favor of 200.
- `/stream/{n}` emits `application/x-ndjson`. `/stream-bytes/{n}` and `/drip` demonstrate incremental delivery. Transfer coding, stream chunk boundaries observed by clients, and connection framing are controlled by the runtime.
- Generated data is limited to 1 MiB, streams to 100 records, redirect chains to 20, and delays to 10 seconds. Oversized size parameters are rejected instead of silently truncated.

### Merge patch fixture

Each request starts with `{"title":"HTTPBin","author":{"name":"demo","active":true},"tags":["http","test"],"obsolete":true}`. Send `Content-Type: application/merge-patch+json` and a JSON patch, e.g. `{"title":"Updated","obsolete":null}`. Null members are removed, nested objects are merged, and arrays or scalars replace the target. The result is returned without persisting it.

### Advanced fixture usage

- Sign a body with `POST /signature/sign`; copy the returned headers and send the same body to `POST /signature/verify`. The public key string is not a secret.
- Pipe the output of `GET /bhttp/encode?kind=response` into `POST /bhttp/decode` with `Content-Type: message/bhttp`, or use the playground's base64 sample. Decoder input is limited to 1 MiB.
- Fetch `/compression/dictionary` via HTTPS, SHA-256 hash the bytes, and send the base64 digest surrounded by colons as `Available-Dictionary` with `Accept-Encoding: dcz, identity;q=0` to `/compression/dcz`. The stored Zstandard frame was generated and independently decompressed with the raw dictionary. Cloudflare edge delivery is not verified; browser-controlled headers require a direct HTTP client.
- `/auth/concealed` accepts a JSON object with unpadded base64url `exporter` (48 bytes), `publicKey` (32), `proof` (64), and `verification` (16). The exporter is test input, not a trusted TLS secret. The result always reports authenticated=false and tlsBound=false when verification succeeds.

## Authentication boundary

Authentication endpoints demonstrate challenge/response syntax. Usernames and passwords are provided as URL parameters, which is unsuitable for real credentials. Digest nonces expire after five minutes and nonce-count replays are rejected within an individual Worker isolate. Cross-isolate nonce validation and durable replay prevention are **not** provided, so Digest endpoints are not suitable for access control. Do not store credentials in this service.

## Platform limits

The Workers Fetch runtime does not offer arbitrary low-level control of HTTP/1.1 framing, 1xx responses, browser redirect details, or all content codings. Brotli may return 501 if no encoder is available. The browser playground cannot programmatically set forbidden request headers or negotiate Digest; use a suitable command-line client for these tests.

Tests verify the implemented contract rather than asserting compatibility with another HTTPBin implementation. Production routing and custom domains must be configured separately; `workers_dev` and preview URLs are disabled.
