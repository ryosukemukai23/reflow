export type ExcludeReason =
  | "robots"
  | "external"
  | "query"
  | "admin-path"
  | "not-html"
  | "http-error"
  | "redirect-external"
  | "noindex"
  | "canonical-other";

export const DEFAULT_PAGES = 50;
export const MAX_PAGES = 200;
export const MIN_DELAY = 3;

const ADMIN_PATHS: RegExp[] = [
  /^\/wp-admin(\/|$)/,
  /^\/wp-login\.php$/,
  /^\/wp-json(\/|$)/,
  /^\/xmlrpc\.php$/,
  /\/feed\/?$/,
];

export function normalizeUrl(raw: string, base?: string): string | null {
  try {
    const u = base ? new URL(raw, base) : new URL(raw);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    u.hash = "";
    return u.toString();
  } catch {
    return null;
  }
}

export function preCheck(url: string, host: string): ExcludeReason | null {
  const u = new URL(url);
  if (u.host !== host) return "external";
  if (u.search) return "query";
  if (ADMIN_PATHS.some((r) => r.test(u.pathname))) return "admin-path";
  return null;
}

export function parseAttrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
  for (const m of tag.matchAll(re)) {
    const name = (m[1] ?? "").toLowerCase();
    if (!(name in out)) out[name] = m[2] ?? m[3] ?? m[4] ?? "";
  }
  return out;
}

function tags(html: string, name: string): Record<string, string>[] {
  const re = new RegExp("<" + name + "\\b[^>]*>", "gi");
  return [...html.matchAll(re)].map((m) => parseAttrs(m[0]));
}

export function isNoindex(header: string | null, html: string): boolean {
  if (header && /noindex/i.test(header)) return true;
  return tags(html, "meta").some(
    (a) => /^(robots|googlebot)$/i.test(a.name ?? "") && /noindex/i.test(a.content ?? ""),
  );
}

export function findCanonical(html: string, pageUrl: string): string | null {
  for (const a of tags(html, "link")) {
    const rel = (a.rel ?? "").toLowerCase().split(/\s+/);
    if (rel.includes("canonical") && a.href) return normalizeUrl(a.href, pageUrl);
  }
  return null;
}

export function findLinks(html: string, pageUrl: string): string[] {
  const out = new Set<string>();
  for (const a of tags(html, "a")) {
    const href = (a.href ?? "").trim();
    if (!href || /^(mailto|tel|javascript|data):/i.test(href)) continue;
    const u = normalizeUrl(href, pageUrl);
    if (u) out.add(u);
  }
  return [...out];
}

export interface Fetched {
  url: string;
  finalUrl: string;
  status: number;
  contentType: string;
  robotsHeader: string | null;
  html: string;
}

export interface Judgement {
  url: string;
  reason: ExcludeReason | null;
  canonical?: string;
}

export function judgePage(f: Fetched, host: string): Judgement {
  const final = normalizeUrl(f.finalUrl) ?? f.url;
  if (new URL(final).host !== host) return { url: f.url, reason: "redirect-external" };
  const pre = preCheck(final, host);
  if (pre) return { url: final, reason: pre };
  if (f.status === 0 || f.status >= 400) return { url: final, reason: "http-error" };
  if (!/text\/html|application\/xhtml\+xml/i.test(f.contentType)) {
    return { url: final, reason: "not-html" };
  }
  if (isNoindex(f.robotsHeader, f.html)) return { url: final, reason: "noindex" };
  const canonical = findCanonical(f.html, final);
  if (canonical && canonical !== final) {
    return { url: final, reason: "canonical-other", canonical };
  }
  return { url: final, reason: null };
}

export function applyBase(url: string, base: string): string {
  const u = new URL(url);
  const b = new URL(base);
  return b.origin + u.pathname + u.search;
}

export function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function buildSitemap(urls: readonly string[]): string {
  const body = urls.map((u) => "  <url><loc>" + escapeXml(u) + "</loc></url>").join("\n");
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    (body ? body + "\n" : "") +
    "</urlset>\n"
  );
}
