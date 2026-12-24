import type { Hono } from "hono";
import { encoder, intParam, json } from "../lib/http";
import {
  boundedBody,
  digestBytes,
  digestField,
  problem,
  type DigestAlgorithm,
} from "../lib/protocol";
import {
  mergePatch,
  patchDepthValid,
  mergePatchMediaType,
  mergePatchTarget,
} from "../lib/merge-patch";

// RFC 9530 integer preference dictionary subset. No extension parameters are accepted.
function digestPreference(value: string | undefined): DigestAlgorithm | null | false {
  if (value === undefined) return null;
  if (!value || value.length > 4096) return false;
  const seen = new Set<string>();
  const weights = new Map<string, number>();
  for (const member of value.split(",")) {
    const match = /^([a-z*][a-z0-9_.*-]*)=(-?\d{1,15})$/.exec(member.trim());
    if (!match || seen.has(match[1]!)) return false;
    const key = match[1]!;
    const weight = Number(match[2]);
    if (weight < 0 || weight > 10) return false;
    seen.add(key);
    weights.set(key, weight);
  }
  const sha256 = weights.get("sha-256") ?? 0;
  const sha512 = weights.get("sha-512") ?? 0;
  if (sha256 === 0 && sha512 === 0) return null;
  return sha512 > sha256 ? "sha-512" : "sha-256";
}

export function registerExtensionRoutes(app: Hono): void {
  app.on(["GET", "HEAD"], "/digest/negotiate", async (c) => {
    const wantContent = c.req.header("want-content-digest");
    const wantRepr = c.req.header("want-repr-digest");
    const content = digestPreference(wantContent);
    const repr = digestPreference(wantRepr);
    const vary = "Want-Content-Digest, Want-Repr-Digest";
    if (content === false || repr === false)
      return problem("Use a dictionary of unique algorithm names and integer weights 0-10.", 400, {
        vary,
      });
    const selectedContent =
      wantContent === undefined && wantRepr === undefined ? "sha-256" : content;
    const bytes = encoder.encode("HTTP digest negotiation fixture\n");
    const head = c.req.method === "HEAD";
    const headers = new Headers({
      "content-type": "text/plain; charset=utf-8",
      "content-length": String(bytes.byteLength),
      "cache-control": "no-store, no-transform",
      vary,
    });
    if (selectedContent)
      headers.set(
        "content-digest",
        digestField(
          selectedContent,
          await digestBytes(head ? new Uint8Array() : bytes, selectedContent),
        ),
      );
    if (repr) headers.set("repr-digest", digestField(repr, await digestBytes(bytes, repr)));
    return new Response(head ? null : bytes, { headers });
  });

  // RFC 9213: only the response policy is under application control.
  app.get("/cache/targeted", (c) => {
    const browser = intParam(c.req.query("browser") ?? "60", 86400);
    const shared = intParam(c.req.query("shared") ?? "120", 86400);
    const cdn = intParam(c.req.query("cdn") ?? "600", 86400);
    if (browser === null || shared === null || cdn === null)
      return problem("Cache lifetimes must be integers between 0 and 86400 seconds.", 400);
    return json({ browser, shared, cdn }, 200, {
      "cache-control": "public, max-age=" + browser + ", s-maxage=" + shared,
      "cdn-cache-control": "max-age=" + cdn,
    });
  });

  // RFC 9218: emit an origin priority signal; no transport scheduling guarantee.
  app.get("/priority", (c) => {
    const urgency = intParam(c.req.query("u") ?? "3", 7);
    const incremental = c.req.query("i") ?? "0";
    if (urgency === null || (incremental !== "0" && incremental !== "1"))
      return problem("Use urgency u=0-7 and incremental i=0 or 1.", 400);
    return json(
      { urgency, incremental: incremental === "1", schedulingControlledByRuntime: true },
      200,
      {
        priority: "u=" + urgency + ", i=?" + incremental,
      },
    );
  });

  // RFC 9264: the same link set in the JSON and Link-field serializations.
  app.get("/links/linkset", (c) => {
    const page = intParam(c.req.query("page") ?? "2", 100, 1);
    const format = c.req.query("format") ?? "json";
    if (page === null || (format !== "json" && format !== "text"))
      return problem("Use page=1-100 and format=json or text.", 400);
    const origin = new URL(c.req.url).origin;
    const href = (n: number) => origin + "/links/header?page=" + n;
    const anchor = href(page);
    const links: Record<string, { href: string }[]> = {};
    if (page < 100) links.next = [{ href: href(page + 1) }];
    if (page > 1) links.prev = [{ href: href(page - 1) }];
    if (format === "text") {
      const body = Object.entries(links)
        .flatMap(([rel, targets]) =>
          targets.map(
            (target) => "<" + target.href + '>; rel="' + rel + '"; anchor="' + anchor + '"',
          ),
        )
        .join(",\n");
      return new Response(body + "\n", {
        headers: { "content-type": "application/linkset", "cache-control": "no-store" },
      });
    }
    return json({ linkset: [{ anchor, ...links }] }, 200, {
      "content-type": "application/linkset+json",
    });
  });

  // RFC 7396: apply the patch to a fresh example for each request.
  app.patch("/patch/merge", async (c) => {
    const headers = { "accept-patch": mergePatchMediaType };
    if (c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase() !== mergePatchMediaType) {
      return problem("Use Content-Type: " + mergePatchMediaType + ".", 415, headers);
    }
    const body = await boundedBody(c.req.raw);
    if (body instanceof Response) return body;
    let patch: unknown;
    try {
      patch = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body));
    } catch {
      return problem("Merge patch content must be valid UTF-8 JSON.", 400, headers);
    }
    if (!patchDepthValid(patch))
      return problem("Merge patch nesting is limited to 64 levels.", 422, headers);
    return new Response(JSON.stringify(mergePatch(mergePatchTarget(), patch)) + "\n", {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
        ...headers,
      },
    });
  });
}
