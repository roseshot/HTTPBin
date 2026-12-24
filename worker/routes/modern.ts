import type { Hono } from "hono";
import { endpoints } from "../../shared/endpoints";
import { encoder, intParam, json, sleep } from "../lib/http";
import { openApi, swagger } from "../lib/openapi";
import {
  ACCEPT_QUERY,
  boundedBody,
  digestBytes,
  digestField,
  matchDigestField,
  preferMinimal,
  problem,
  type DigestAlgorithm,
} from "../lib/protocol";

export function registerModernRoutes(app: Hono): void {
  // RFC 10008: a safe, idempotent query fixture, without persistent state.
  app.on("QUERY", "/query", async (c) => {
    const headers = { "accept-query": ACCEPT_QUERY };
    const contentType = c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase();
    if (!contentType) return problem("QUERY requires a Content-Type field.", 400, headers);
    if (contentType !== "application/json")
      return problem("Only application/json queries are supported.", 415, headers);
    const accept = c.req.header("accept");
    if (
      accept &&
      !accept.split(",").some((part) => {
        const [media = "", ...options] = part.trim().toLowerCase().split(";");
        const quality = options.find((option) => /^\s*q=/.test(option));
        const q = quality ? Number(quality.split("=")[1]) : 1;
        return (
          (media.trim() === "application/json" ||
            media.trim() === "application/*" ||
            media.trim() === "*/*") &&
          Number.isFinite(q) &&
          q > 0 &&
          q <= 1
        );
      })
    )
      return problem("Only application/json query results are available.", 406, headers);
    const body = await boundedBody(c.req.raw);
    if (body instanceof Response) return body;
    let query: unknown;
    try {
      query = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body));
    } catch {
      return problem("QUERY content must be valid UTF-8 JSON.", 400, headers);
    }
    return json({ query }, 200, headers);
  });

  const DIGEST_BODY = "HTTP content digest fixture\n";
  app.on(["GET", "HEAD"], "/digest/generate/:algorithm", async (c) => {
    const algorithm = c.req.param("algorithm").toLowerCase() as DigestAlgorithm;
    if (algorithm !== "sha-256" && algorithm !== "sha-512")
      return problem("Supported digests: sha-256, sha-512.", 400);
    const content = encoder.encode(DIGEST_BODY);
    const representation = digestField(algorithm, await digestBytes(content, algorithm));
    const transmitted = c.req.method === "HEAD" ? new Uint8Array() : content;
    const contentDigest = digestField(algorithm, await digestBytes(transmitted, algorithm));
    return new Response(c.req.method === "HEAD" ? null : content, {
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "content-length": String(content.byteLength),
        "content-digest": contentDigest,
        "repr-digest": representation,
        "cache-control": "no-store",
      },
    });
  });

  app.post("/digest/verify", async (c) => {
    const field = c.req.header("content-digest");
    if (!field) return problem("A Content-Digest request field is required.", 400);
    const requested = c.req.query("algorithm")?.toLowerCase() || "sha-256";
    if (requested !== "sha-256" && requested !== "sha-512")
      return problem("Supported digests: sha-256, sha-512.", 400);
    const body = await boundedBody(c.req.raw);
    if (body instanceof Response) return body;
    const result = matchDigestField(field, await digestBytes(body, requested), requested);
    if (result === "invalid")
      return problem(
        "Content-Digest must be an RFC 9530 structured byte-sequence dictionary containing the selected algorithm.",
        400,
      );
    if (result === "mismatch")
      return problem("Content-Digest does not match the received request content.", 422);
    return json({ verified: true, algorithm: requested, bytes: body.byteLength });
  });

  // RFC 7240: preferences are advisory; the response acknowledges the applied choice.
  app.post("/prefer", async (c) => {
    const body = await boundedBody(c.req.raw);
    if (body instanceof Response) return body;
    const minimal = preferMinimal(c.req.header("prefer") ?? null);
    const headers = { "preference-applied": minimal ? "return=minimal" : "return=representation" };
    if (minimal) return new Response(null, { status: 204, headers });
    return json({ receivedBytes: body.byteLength }, 200, headers);
  });

  // RFC 6266 and RFC 8187: UTF-8 filename in Content-Disposition.
  app.get("/download", (c) => {
    const filename = c.req.query("filename") || "sample.txt";
    if (
      filename.length > 200 ||
      [...filename].some(
        (char) =>
          char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127 || char === "/" || char === "\\",
      ) ||
      filename === "." ||
      filename === ".."
    ) {
      return problem("Invalid download filename.", 400);
    }
    const fallback = filename.replace(/[^\x20-\x7e]/g, "_").replace(/[";]/g, "_");
    const disposition =
      'attachment; filename="' +
      fallback +
      '"; filename*=UTF-8\x27\x27' +
      encodeURIComponent(filename);
    return new Response("HTTP download fixture\n", {
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "content-disposition": disposition,
        "cache-control": "no-store",
      },
    });
  });

  // RFC 9745 and RFC 8594: deprecation is a structured date; Sunset is an HTTP-date.
  app.get("/deprecation", () =>
    json({ deprecated: true, replacement: "/get" }, 200, {
      deprecation: "@1735689600",
      sunset: "Sun, 31 Dec 2028 23:59:59 GMT",
      link: '</get>; rel="successor-version"',
    }),
  );

  // RFC 9110 section 10.2.3 and RFC 6585 section 4: retry hints without sleeping.
  app.get("/retry-after/:seconds", (c) => {
    const delay = intParam(c.req.param("seconds"), 86400);
    const status = c.req.query("status") ?? "503";
    const format = c.req.query("format") ?? "seconds";
    if (delay === null)
      return problem("Retry delay must be an integer between 0 and 86400 seconds.", 400);
    if (status !== "429" && status !== "503")
      return problem("Retry status must be 429 or 503.", 400);
    if (format !== "seconds" && format !== "date")
      return problem("Retry format must be seconds or date.", 400);
    const value =
      format === "date" ? new Date(Date.now() + delay * 1000).toUTCString() : String(delay);
    return problem("Simulated retryable response.", Number(status), { "retry-after": value });
  });

  // RFC 8288: typed Web Links in the response header.
  app.get("/links/header", (c) => {
    const page = intParam(c.req.query("page") || "1", 100, 1);
    if (page === null) return problem("Page must be between 1 and 100.", 400);
    const links = ["</links/header?page=" + Math.min(100, page + 1) + '>; rel="next"'];
    if (page > 1) links.push("</links/header?page=" + (page - 1) + '>; rel="prev"');
    return json({ page }, 200, { link: links.join(", ") });
  });

  // RFC 9651: a valid Structured Fields Dictionary example.
  app.get("/structured-fields", () =>
    json({ field: "example-dictionary" }, 200, {
      "example-dictionary": "count=42, active, updated=@1735689600",
    }),
  );

  // RFC 10036: response-side incremental forwarding; intermediaries may ignore it.
  app.on(["GET", "HEAD"], "/stream/incremental/:n", (c) => {
    const count = intParam(c.req.param("n"), 100, 1);
    const interval = intParam(c.req.query("interval") ?? "100", 1000);
    if (count === null || interval === null || (count - 1) * interval > 10000) {
      return problem(
        "Use 1-100 records, an interval of 0-1000 ms, and at most 10 seconds total delay.",
        400,
      );
    }
    const headers = {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store",
      incremental: "?1",
    };
    if (c.req.method === "HEAD") return new Response(null, { headers });
    let index = 0;
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      async pull(controller) {
        if (index > 0 && interval > 0) await sleep(interval);
        if (cancelled) return;
        controller.enqueue(encoder.encode(JSON.stringify({ id: index++ }) + "\n"));
        if (index === count) controller.close();
      },
      cancel() {
        cancelled = true;
      },
    });
    return new Response(body, { headers });
  });

  // RFC 9875: bounded, opaque group identifiers; no local cache is maintained.
  const groupNames = (primary: string, url: string): string[] | null => {
    const names = [primary, ...new URL(url).searchParams.getAll("group")];
    if (names.length > 32 || names.some((name) => !/^[A-Za-z0-9_-]{1,32}$/.test(name))) return null;
    return [...new Set(names)];
  };
  const groupField = (names: string[]) => names.map((name) => '"' + name + '"').join(", ");
  app.get("/cache/groups/:group", (c) => {
    const names = groupNames(c.req.param("group"), c.req.url);
    if (!names)
      return problem("Use 1-32 groups of 1-32 ASCII letters, digits, underscores or hyphens.", 400);
    return json({ groups: names }, 200, {
      "cache-control": "public, max-age=60",
      "cache-groups": groupField(names),
    });
  });
  app.post("/cache/groups/:group/invalidate", (c) => {
    const names = groupNames(c.req.param("group"), c.req.url);
    if (!names)
      return problem("Use 1-32 groups of 1-32 ASCII letters, digits, underscores or hyphens.", 400);
    return new Response(null, {
      status: 204,
      headers: { "cache-control": "no-store", "cache-group-invalidation": groupField(names) },
    });
  });

  // RFC 9727 / RFC 9264: discover this service and its documentation.
  app.get("/.well-known/api-catalog", (c) => {
    const origin = new URL(c.req.url).origin;
    const catalog = {
      linkset: [
        {
          anchor: origin + "/",
          "service-desc": [{ href: origin + "/openapi.json", type: "application/json" }],
          "service-doc": [{ href: origin + "/docs", type: "text/html" }],
        },
      ],
    };
    return new Response(JSON.stringify(catalog, null, 2) + "\n", {
      headers: {
        "content-type":
          'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
        "cache-control": "no-store",
      },
    });
  });

  // RFC 9652: a Structured Field list of URI-template strings, not Link syntax.
  app.get("/links/template", () =>
    json({ variables: { page: "Page index (1-100)" } }, 200, {
      "link-template": '"/links/header{?page}"; rel="collection"',
    }),
  );

  // RFC 9211: synthetic cache observations, not Cloudflare cache telemetry.
  app.get("/cache/status", (c) => {
    const scenario = c.req.query("scenario") ?? "hit";
    const fields = {
      hit: "HTTPBinFixture; hit; ttl=60",
      miss: "HTTPBinFixture; fwd=uri-miss; stored",
      stale: "HTTPBinFixture; fwd=stale; fwd-status=304",
    } as const;
    if (scenario !== "hit" && scenario !== "miss" && scenario !== "stale")
      return problem("Cache scenario must be hit, miss or stale.", 400);
    return json({ simulated: true, scenario }, 200, { "cache-status": fields[scenario] });
  });

  // RFC 9209: simulated intermediary outcomes; never connect to a next hop.
  app.get("/proxy/status", (c) => {
    const scenario = c.req.query("scenario") ?? "ok";
    if (scenario === "ok")
      return json({ simulated: true, scenario }, 200, {
        "proxy-status": "HTTPBinFixture; received-status=200",
      });
    if (
      scenario !== "dns_error" &&
      scenario !== "connection_refused" &&
      scenario !== "connection_timeout"
    ) {
      return problem(
        "Proxy scenario must be ok, dns_error, connection_refused or connection_timeout.",
        400,
      );
    }
    return problem(
      "Simulated proxy error: " + scenario,
      scenario === "connection_timeout" ? 504 : 502,
      {
        "proxy-status": "HTTPBinFixture; error=" + scenario,
      },
    );
  });

  app.get("/openapi.json", (c) =>
    json(openApi(new URL(c.req.url).origin), 200, {
      link: '</.well-known/api-catalog>; rel="api-catalog"',
    }),
  );
  app.get("/spec.json", (c) => json(swagger(new URL(c.req.url).origin)));
  app.get("/__meta/endpoints", () => json(endpoints));
}
