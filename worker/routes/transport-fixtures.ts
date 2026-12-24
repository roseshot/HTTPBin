import type { Hono } from "hono";
import { json } from "../lib/http";
import { problem } from "../lib/protocol";

export function registerTransportFixtures(app: Hono): void {
  // RFC 9532: fixed synthetic CNAME chains. Never perform DNS or network requests.
  app.get("/proxy/alias", (c) => {
    const scenario = c.req.query("scenario") ?? "chain";
    const chains = {
      chain: ["alias.example.test", "service.example.test"],
      none: [],
      escaped: [
        "comma,name.example.test",
        "dot\\.label.example.test",
        "backslash\\\\name.example.test",
      ],
    } as const;
    if (scenario !== "chain" && scenario !== "none" && scenario !== "escaped")
      return problem("Use chain, none or escaped.", 400);
    const aliases = chains[scenario];
    const encoded = aliases
      .map((name) =>
        encodeURIComponent(name).replace(
          /[!'()*]/g,
          (char) => "%" + char.charCodeAt(0).toString(16).toUpperCase(),
        ),
      )
      .join(",");
    return json({ simulated: true, aliases }, 200, {
      "proxy-status": 'HTTPBinFixture; next-hop="192.0.2.1"; next-hop-aliases="' + encoded + '"',
    });
  });
  // RFC 8470: only the request field is visible, not the TLS handshake.
  app.get("/early-data", (c) => {
    const early = c.req.header("early-data");
    if (early === "1")
      return problem("Retry this fixture without Early-Data.", 425, { vary: "Early-Data" });
    if (early !== undefined)
      return problem("Early-Data must be 1 or absent.", 400, { vary: "Early-Data" });
    return json({ earlyData: false, tlsVerified: false }, 200, { vary: "Early-Data" });
  });
  // RFC 7838: do not redirect to arbitrary hosts or persist alternative mappings.
  app.get("/alt-svc", (c) => {
    const mode = c.req.query("mode") ?? "advertise";
    if (mode !== "advertise" && mode !== "clear") return problem("Use advertise or clear.", 400);
    const url = new URL(c.req.url);
    if (url.protocol !== "https:") return problem("Alt-Svc fixture requires HTTPS.", 400);
    const port = url.port || "443";
    const field = mode === "clear" ? "clear" : 'h3=":' + port + '"; ma=0';
    return json({ mode, simulated: true, alternativeVerified: false }, 200, { "alt-svc": field });
  });
}
