import { buildSvg, parsePh } from "./url.js";

export interface PhResponse {
  status: number;
  type: string;
  cache: string;
  body: string;
}

const PREFIX = "/api/ph/";

const bad = (message: string): PhResponse => ({
  status: 400,
  type: "text/plain; charset=utf-8",
  cache: "public, s-maxage=60",
  body: `Bad request: ${message}\n`,
});

// rawUrl は、リクエストのパスとクエリ（例: /api/ph/cc/000/600x400.svg?text=Hi）
export function handlePh(rawUrl: string): PhResponse {
  let url: URL;
  try {
    url = new URL(rawUrl, "http://localhost");
  } catch {
    return bad("url");
  }
  if (!url.pathname.startsWith(PREFIX)) return bad("path");

  let segments: string[];
  try {
    segments = url.pathname.slice(PREFIX.length).split("/").map(decodeURIComponent);
  } catch {
    return bad("path");
  }

  const result = parsePh(segments, url.searchParams.get("text"));
  if (!result.ok) return bad(result.error);

  return {
    status: 200,
    type: "image/svg+xml; charset=utf-8",
    cache: "public, max-age=3600, s-maxage=86400",
    body: buildSvg(result.spec),
  };
}
