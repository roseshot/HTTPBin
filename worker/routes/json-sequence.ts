import type { Hono } from "hono";
import { encoder, intParam, json, sleep } from "../lib/http";
import { boundedBody, problem } from "../lib/protocol";

export function registerJsonSequenceRoutes(app: Hono): void {
  // RFC 7464 encoder: RS + UTF-8 JSON + LF.
  app.on(["GET", "HEAD"], "/stream/json-seq/:n", (c) => {
    const count = intParam(c.req.param("n"), 100, 1),
      interval = intParam(c.req.query("interval") ?? "0", 1000);
    if (count === null || interval === null || (count - 1) * interval > 10000)
      return problem(
        "Use 1-100 records, 0-1000 ms interval, and at most 10 seconds total delay.",
        400,
      );
    const headers = { "content-type": "application/json-seq", "cache-control": "no-store" };
    if (c.req.method === "HEAD") return new Response(null, { headers });
    let index = 0,
      cancelled = false;
    const stream = new ReadableStream<Uint8Array>({
      async pull(controller) {
        if (index > 0 && interval > 0) await sleep(interval);
        if (cancelled) return;
        controller.enqueue(encoder.encode("\u001e" + JSON.stringify({ id: index++ }) + "\n"));
        if (index === count) controller.close();
      },
      cancel() {
        cancelled = true;
      },
    });
    return new Response(stream, { headers });
  });
  // Strict encoder-format validation, recovering at the next RS after errors.
  app.post("/json-seq/parse", async (c) => {
    if (
      c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json-seq"
    )
      return problem("Use application/json-seq.", 415);
    const bytes = await boundedBody(c.req.raw);
    if (bytes instanceof Response) return bytes;
    if (bytes.length && bytes[0] !== 30) return problem("Sequence must begin with RS.", 400);
    const records: { index: number; value: unknown }[] = [];
    const errors: number[] = [];
    let start = 0,
      index = 0;
    for (let end = 1; end <= bytes.length; end++) {
      if (end < bytes.length && bytes[end] !== 30) continue;
      if (end === start + 1) {
        start = end;
        continue;
      } // consecutive RS are ignored
      if (index >= 100) return problem("At most 100 records.", 413);
      try {
        if (bytes[end - 1] !== 10) throw Error("Missing LF");
        const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
          bytes.subarray(start + 1, end - 1),
        );
        records.push({ index, value: JSON.parse(text) });
      } catch {
        errors.push(index);
      }
      index++;
      start = end;
    }
    return json({ records, errors });
  });
}
