import type { IncomingMessage, ServerResponse } from "node:http";
import { handlePh } from "../../src/features/dummy-image/handler.js";

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.statusCode = 405;
    res.setHeader("Allow", "GET, HEAD");
    res.end();
    return;
  }
  const r = handlePh(req.url ?? "");
  res.statusCode = r.status;
  res.setHeader("Content-Type", r.type);
  res.setHeader("Cache-Control", r.cache);
  res.end(req.method === "HEAD" ? undefined : r.body);
}
