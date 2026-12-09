import type { IncomingMessage, ServerResponse } from "node:http";
import { handlePh } from "../src/features/dummy-image/handler.js";

const PREFIX = "/api/ph/";

function toTarget(rawUrl: string): string {
  let url: URL;
  try {
    url = new URL(rawUrl, "http://localhost");
  } catch {
    return PREFIX;
  }
  if (url.pathname.startsWith(PREFIX)) return rawUrl;
  const parts = url.searchParams.getAll("path");
  const text = url.searchParams.get("text");
  const query = text !== null ? "?text=" + encodeURIComponent(text) : "";
  return PREFIX + parts.join("/") + query;
}

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.statusCode = 405;
    res.setHeader("Allow", "GET, HEAD");
    res.end();
    return;
  }
  const r = handlePh(toTarget(req.url ?? ""));
  res.statusCode = r.status;
  res.setHeader("Content-Type", r.type);
  res.setHeader("Cache-Control", r.cache);
  res.end(req.method === "HEAD" ? undefined : r.body);
}
