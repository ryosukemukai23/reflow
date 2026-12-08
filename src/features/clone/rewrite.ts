import { scanSrcset } from "../path-convert/scan-srcset";

export type Lookup = (value: string) => string | undefined;
export type Rel = (local: string) => string;

export function rewriteSrcset(value: string, lookup: Lookup, rel: Rel): string {
  const urls = scanSrcset(value);
  let out = "";
  let pos = 0;
  for (const u of urls) {
    const local = lookup(u.value);
    if (!local) continue;
    out += value.slice(pos, u.start) + rel(local);
    pos = u.end;
  }
  return out + value.slice(pos);
}

export function rewriteCssUrls(css: string, lookup: Lookup, rel: Rel, quote = true): string {
  return css.replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/g, (m, _q: string, v: string) => {
    if (/^data:/i.test(v)) return m;
    const local = lookup(v);
    if (!local) return m;
    const path = rel(local);
    return quote ? `url("${path}")` : `url(${path})`;
  });
}

export function rewriteHtmlExtras(html: string, lookup: Lookup, rel: Rel): string {
  let out = html.replace(
    /\b(srcset)=(["'])(.*?)\2/gi,
    (_m, attr: string, q: string, v: string) => attr + "=" + q + rewriteSrcset(v, lookup, rel) + q,
  );
  out = out.replace(
    /\bstyle=(["'])(.*?)\1/gi,
    (_m, q: string, v: string) => "style=" + q + rewriteCssUrls(v, lookup, rel, false) + q,
  );
  out = out.replace(
    /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (_m, open: string, body: string, close: string) => open + rewriteCssUrls(body, lookup, rel) + close,
  );
  return out;
}
