export type CoverageLevel = "subset" | "demonstration" | "runtime";

export interface StandardCoverage {
  rfc: number;
  title: string;
  level: CoverageLevel;
  implemented: string;
  missing: string;
}

export const standards: StandardCoverage[] = [
  {
    rfc: 7239,
    title: "Forwarded HTTP Extension",
    level: "subset",
    implemented:
      "ASCII Forwarded field parsing including quoted strings, extension parameters and duplicate-name rejection.",
    missing: "No node/host semantic validation, trusted proxy chain or actual forwarding.",
  },
  {
    rfc: 4647,
    title: "Matching of Language Tags",
    level: "subset",
    implemented:
      "Basic language range filtering with fixed offered languages, specificity and HTTP weights.",
    missing: "No extended filtering, lookup or complete language registry validation.",
  },
  {
    rfc: 6585,
    title: "Additional HTTP Status Codes",
    level: "subset",
    implemented: "428 conditional-write requirement and existing 429 Retry-After fixtures.",
    missing: "No real rate-limiting service or durable conditional updates.",
  },
  {
    rfc: 9052,
    title: "CBOR Object Signing and Encryption: Structures and Process",
    level: "subset",
    implemented:
      "Tagged COSE_Sign1, protected algorithm, embedded payload and signature structure.",
    missing:
      "Fixed profile only; no detached payload, external AAD, other COSE structures or identity verification.",
  },
  {
    rfc: 9864,
    title: "Fully-Specified Algorithms for JOSE and COSE",
    level: "subset",
    implemented: "COSE Ed25519 algorithm identifier -19 with actual signing and verification.",
    missing: "Other fully specified algorithms and JOSE profiles not implemented.",
  },
  {
    rfc: 7516,
    title: "JSON Web Encryption",
    level: "subset",
    implemented: "Compact dir/A256GCM with random 96-bit IV and authenticated protected header.",
    missing:
      "Public test key, no real confidentiality, key management, other algorithms or general JOSE headers.",
  },
  {
    rfc: 7638,
    title: "JSON Web Key Thumbprint",
    level: "subset",
    implemented: "SHA-256 over required canonical RSA, EC and OKP public members.",
    missing:
      "No symmetric/private input, other hash functions or cryptographic key validity checks.",
  },
  {
    rfc: 9278,
    title: "JWK Thumbprint URI",
    level: "subset",
    implemented: "SHA-256 thumbprint URN.",
    missing: "No other registered hash algorithms or ownership verification.",
  },
  {
    rfc: 8742,
    title: "CBOR Sequences",
    level: "subset",
    implemented: "Concatenated JSON-compatible CBOR item stream and bounded sequence decoder.",
    missing: "No general CBOR streaming decoder, tags or byte strings.",
  },
  {
    rfc: 8037,
    title: "CFRG Elliptic Curve Algorithms for JOSE",
    level: "subset",
    implemented: "OKP public JWK member handling for thumbprint computation.",
    missing: "No JOSE EdDSA or ECDH key agreement implementation.",
  },
  {
    rfc: 8949,
    title: "Concise Binary Object Representation",
    level: "subset",
    implemented:
      "Definite-length JSON-compatible encoding and decoding, finite floats and text-key maps.",
    missing:
      "No tags, byte strings, non-string map keys, indefinite lengths or deterministic encoding claim.",
  },
  {
    rfc: 8785,
    title: "JSON Canonicalization Scheme",
    level: "subset",
    implemented:
      "Duplicate detection, valid Unicode, UTF-16 key sorting and ECMAScript serialization.",
    missing: "Bounded JSON input; numbers use IEEE 754 binary64.",
  },
  {
    rfc: 7515,
    title: "JSON Web Signature",
    level: "subset",
    implemented: "Fixed compact HS256 profile with actual verification.",
    missing:
      "Public test key; no arbitrary JOSE headers, detached content or identity verification.",
  },
  {
    rfc: 7518,
    title: "JSON Web Algorithms",
    level: "subset",
    implemented: "HS256 with a 264-bit public test key and A256GCM with a 256-bit public test key.",
    missing: "Other JOSE algorithms not implemented.",
  },
  {
    rfc: 6570,
    title: "URI Template",
    level: "subset",
    implemented:
      "Eight operators with string scalars, lists and associative maps, prefix and explode modifiers.",
    missing:
      "String members only; no general template literal validation or complete interoperability suite.",
  },
  {
    rfc: 4648,
    title: "Base-N Encodings",
    level: "subset",
    implemented: "Canonical padded Base32 and unpadded base64url encoding/decoding.",
    missing: "Limited encoding profiles; no generic base alphabet configuration.",
  },
  {
    rfc: 7464,
    title: "JSON Text Sequences",
    level: "subset",
    implemented: "RS/LF framed UTF-8 JSON streams and strict encoder-format parser with recovery.",
    missing:
      "Parser buffers up to 1 MiB and requires LF on every record; no general streaming parser.",
  },
  {
    rfc: 9532,
    title: "HTTP Proxy-Status Parameter for Next-Hop Aliases",
    level: "demonstration",
    implemented: "Synthetic chain, empty chain and percent-encoded special characters.",
    missing: "No DNS resolution or proxy telemetry.",
  },
  {
    rfc: 8470,
    title: "Using Early Data in HTTP",
    level: "demonstration",
    implemented: "425 rejection for Early-Data: 1 and uncached response.",
    missing: "No TLS 0-RTT inspection or replay detection.",
  },
  {
    rfc: 7838,
    title: "HTTP Alternative Services",
    level: "demonstration",
    implemented: "Same-origin HTTPS Alt-Svc with zero max-age and clear.",
    missing: "No alternative connection verification or transport control.",
  },
  {
    rfc: 6902,
    title: "JSON Patch",
    level: "subset",
    implemented: "All six operation types on a stateless fixture, bounded size and depth.",
    missing: "No persistent writes, arbitrary target input or whole-document removal.",
  },
  {
    rfc: 6901,
    title: "JSON Pointer",
    level: "subset",
    implemented: "Escaped member names, root pointers and array index resolution for JSON Patch.",
    missing: "No URI-fragment representation.",
  },
  {
    rfc: 8246,
    title: "HTTP Immutable Responses",
    level: "demonstration",
    implemented: "Stable versioned fixture and immutable directive.",
    missing: "No actual cache behavior guarantee.",
  },
  {
    rfc: 5861,
    title: "HTTP Cache-Control Extensions for Stale Content",
    level: "demonstration",
    implemented: "stale-while-revalidate and stale-if-error response policy.",
    missing: "No real intermediary cache or stale response management.",
  },
  {
    rfc: 8942,
    title: "HTTP Client Hints",
    level: "subset",
    implemented: "HTTPS Accept-CH, Vary and a low-entropy mobile hint representation.",
    missing: "No browser opt-in lifecycle or high-entropy collection.",
  },
  {
    rfc: 9421,
    title: "HTTP Message Signatures",
    level: "subset",
    implemented:
      "Fixed HMAC-SHA256 and Ed25519 request component profiles and content digest, signing and verification.",
    missing:
      "Public test key; no authentication, replay protection, arbitrary components or other algorithms.",
  },
  {
    rfc: 9292,
    title: "Binary Representation of HTTP Messages",
    level: "subset",
    implemented:
      "Known- and indeterminate-length request and response fixtures and decoder, including chunk concatenation, informational responses and padding.",
    missing: "No non-ASCII fields or forwarding; bounded custom message encoding.",
  },
  {
    rfc: 9842,
    title: "Compression Dictionary Transport",
    level: "subset",
    implemented:
      "HTTPS dictionary advertisement and real precompressed dcz and dcb responses with hash negotiation and identity fallback.",
    missing: "No dynamic compression, dictionary store or verified edge delivery.",
  },
  {
    rfc: 9729,
    title: "Concealed HTTP Authentication",
    level: "demonstration",
    implemented:
      "Offline Ed25519 signature and verification-value checks over synthetic exporter bytes.",
    missing: "No real TLS exporter, Authorization scheme processing or connection authentication.",
  },
  {
    rfc: 9110,
    title: "HTTP Semantics",
    level: "subset",
    implemented:
      "Methods and status codes, HEAD and OPTIONS, redirects, conditional requests, single and multipart byte ranges, language negotiation, and conditional write fixtures.",
    missing:
      "Informational 1xx responses and general-purpose representation negotiation are not implemented; multipart ranges have strict resource caps.",
  },
  {
    rfc: 9111,
    title: "HTTP Caching",
    level: "subset",
    implemented:
      "Stable cache fixtures, Cache-Control, ETag and Last-Modified validators, and conditional 304 responses.",
    missing:
      "This service is not an HTTP cache and does not implement intermediary storage, freshness calculations, or shared-cache revalidation.",
  },
  {
    rfc: 7617,
    title: "HTTP Basic Authentication",
    level: "subset",
    implemented:
      "Basic challenges, case-insensitive scheme parsing, and UTF-8 credential decoding.",
    missing:
      "Credentials are test inputs in URLs, not a secure user-management or access-control system.",
  },
  {
    rfc: 7616,
    title: "HTTP Digest Authentication",
    level: "demonstration",
    implemented:
      "MD5 and SHA-256 challenge/response, expiring nonces, and per-isolate nonce-count replay checks.",
    missing:
      "Nonce and replay state are not shared across Worker isolates; this is not production-ready authentication.",
  },
  {
    rfc: 6750,
    title: "OAuth 2.0 Bearer Token Usage",
    level: "demonstration",
    implemented: "The Authorization: Bearer header format and a challenge example.",
    missing: "Tokens are not issued, verified, scoped, introspected, or authorized.",
  },
  {
    rfc: 6265,
    title: "HTTP State Management",
    level: "subset",
    implemented:
      "Set-Cookie examples, Cookie inspection and deletion, name validation, and Secure cookies on HTTPS.",
    missing:
      "No browser cookie jar, full user-agent processing, or session lifecycle is implemented.",
  },
  {
    rfc: 10008,
    title: "HTTP QUERY Method",
    level: "subset",
    implemented:
      "Safe, idempotent QUERY fixture with JSON content, Accept-Query discovery, and media-type validation.",
    missing:
      "No persistent query engine or QUERY cache. Browser and edge support should be validated in deployment.",
  },
  {
    rfc: 9457,
    title: "Problem Details for HTTP APIs",
    level: "subset",
    implemented:
      "Shared application error responses using application/problem+json and standardized problem members.",
    missing:
      "Platform-generated error pages and arbitrary HTTP status fixtures are not rewritten as problem details.",
  },
  {
    rfc: 9530,
    title: "HTTP Digest Fields",
    level: "subset",
    implemented:
      "SHA-256 and SHA-512 Content-Digest and Repr-Digest fixtures, plus request-content verification and independent integer-weight digest negotiation.",
    missing:
      "No trailer digests, general structured-field preference parser, or signature-based authentication.",
  },
  {
    rfc: 9651,
    title: "Structured Field Values",
    level: "subset",
    implemented:
      "Item/List/Dictionary parsing and serialization, eight bare types, inner lists and parameters; typed JSON inspection.",
    missing:
      "Typed decimal input must already have at most three fractional digits; no full interoperability conformance suite.",
  },
  {
    rfc: 7240,
    title: "Prefer",
    level: "demonstration",
    implemented: "return=minimal and Preference-Applied response behavior.",
    missing: "Other preference tokens, including respond-async, are not implemented.",
  },
  {
    rfc: 6266,
    title: "Content-Disposition",
    level: "subset",
    implemented: "Attachment Content-Disposition with ASCII fallback and RFC 8187 UTF-8 filename*.",
    missing: "No full Content-Disposition parser or user-agent download handling.",
  },
  {
    rfc: 8288,
    title: "Web Linking",
    level: "subset",
    implemented:
      "Typed Link fixtures and bounded ASCII Link field parser with raw references, repeated parameters and relation extraction.",
    missing: "No full parameter semantics, URI resolution or linked-resource graph.",
  },
  {
    rfc: 8594,
    title: "Sunset",
    level: "demonstration",
    implemented: "Sunset date and successor Link fixture.",
    missing: "The sample does not represent real lifecycle policy.",
  },
  {
    rfc: 9745,
    title: "Deprecation Response Field",
    level: "demonstration",
    implemented: "Structured Deprecation date with an example Sunset and successor link.",
    missing:
      "The sample is illustrative and is not the deprecation schedule of the service itself.",
  },
  {
    rfc: 10036,
    title: "Incremental Forwarding of HTTP Messages",
    level: "demonstration",
    implemented: "Response-side Incremental Boolean field and bounded timed NDJSON delivery.",
    missing:
      "No intermediary forwarding guarantees, early-response or bidirectional request streaming support.",
  },
  {
    rfc: 9875,
    title: "HTTP Cache Groups",
    level: "demonstration",
    implemented:
      "Cache-Groups and unsafe-method Cache-Group-Invalidation with up to 32 group identifiers.",
    missing: "No managed cache, cache invalidation enforcement, or CDN purge.",
  },
  {
    rfc: 9727,
    title: "API Catalog Discovery",
    level: "subset",
    implemented:
      "Well-known API catalog with RFC 9264 Linkset JSON, profile, service-desc and service-doc.",
    missing: "No external or multi-service catalog management.",
  },
  {
    rfc: 9652,
    title: "Link-Template HTTP Header Field",
    level: "demonstration",
    implemented: "Structured field URI-template example linking to pagination.",
    missing: "No general URI-template parser or expansion engine.",
  },
  {
    rfc: 9211,
    title: "Cache-Status HTTP Response Header Field",
    level: "demonstration",
    implemented: "Synthetic cache hit, miss and stale revalidation observations.",
    missing: "No actual cache instrumentation or cache implementation.",
  },
  {
    rfc: 9209,
    title: "Proxy-Status HTTP Response Header Field",
    level: "demonstration",
    implemented: "Synthetic intermediary success, DNS and connection error fields.",
    missing: "No proxy forwarding or real intermediary error instrumentation.",
  },
  {
    rfc: 9213,
    title: "Targeted HTTP Cache Control",
    level: "demonstration",
    implemented: "Independent browser, shared-cache and CDN freshness directives.",
    missing: "No guarantee that intermediary caches retain or honor these fields.",
  },
  {
    rfc: 9218,
    title: "Extensible Prioritization Scheme for HTTP",
    level: "demonstration",
    implemented: "Origin Priority response field with urgency and incremental parameters.",
    missing: "No HTTP/2 or HTTP/3 transport scheduler control.",
  },
  {
    rfc: 9264,
    title: "Linkset",
    level: "subset",
    implemented:
      "Equivalent application/linkset and application/linkset+json pagination representations.",
    missing: "No general-purpose Linkset parser or external link graph.",
  },
  {
    rfc: 7396,
    title: "JSON Merge Patch",
    level: "subset",
    implemented: "Bounded recursive merge, member deletion, scalar and array replacement.",
    missing: "Stateless sample target only; no persistent resource updates.",
  },
  {
    rfc: 5789,
    title: "PATCH Method for HTTP",
    level: "demonstration",
    implemented: "PATCH with Accept-Patch discovery and media-type validation.",
    missing: "No persistent writes or cross-request concurrency control.",
  },
  {
    rfc: 9112,
    title: "HTTP/1.1 Message Syntax",
    level: "runtime",
    implemented: "The Worker exchanges HTTP requests and responses through the Fetch API.",
    missing:
      "Message framing, chunked transfer coding, and connection management are not exposed to application code.",
  },
  {
    rfc: 9113,
    title: "HTTP/2",
    level: "runtime",
    implemented: "The Cloudflare edge may negotiate HTTP/2 with clients.",
    missing:
      "Frame encoding, HPACK, stream prioritization, and connection-level controls are not available to this Worker.",
  },
  {
    rfc: 9114,
    title: "HTTP/3",
    level: "runtime",
    implemented: "The Cloudflare edge may negotiate HTTP/3 with clients.",
    missing:
      "QUIC streams, packet handling, and transport behavior cannot be controlled by the application.",
  },
];

export const coverageLabels: Record<CoverageLevel, string> = {
  subset: "Implemented subset",
  demonstration: "Demonstration only",
  runtime: "Runtime controlled",
};

export const unsupportedCapabilities = [
  "1xx informational responses and raw HTTP message framing",
  "Multipart byte-range responses (multipart/byteranges)",
  "Persistent authentication, token verification, and cross-isolate Digest replay protection",
  "HTTP/2 frame controls and HTTP/3 QUIC transport controls",
  "Browser-forbidden request headers and direct inspection of intermediate redirects",
] as const;

export function rfcUrl(rfc: number): string {
  return `https://www.rfc-editor.org/rfc/rfc${rfc}.html`;
}
