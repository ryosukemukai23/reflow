import { parseCss, stringifyCss, type CssNode } from "./css";

const matches = (re: RegExp, text: string, group = 1): string[] =>
  [...text.matchAll(re)].map((m) => m[group] as string);
const words = (s: string) => s.split(/\s+/).filter(Boolean);

export function extractClassesFromHtml(html: string): Set<string> {
  return new Set(matches(/class\s*=\s*["']([^"']+)["']/gi, html).flatMap(words));
}

export function extractAttributesFromHtml(html: string): Set<string> {
  const out = new Set<string>();
  for (const v of matches(/\bid\s*=\s*["']([^"']+)["']/gi, html)) out.add(`id:${v}`);
  for (const v of matches(/\bname\s*=\s*["']([^"']+)["']/gi, html)) out.add(`name:${v}`);
  for (const v of matches(/\btype\s*=\s*["']([^"']+)["']/gi, html)) out.add(`type:${v}`);
  for (const v of matches(/\b(data-[a-zA-Z0-9_-]+)\s*=\s*["'][^"']+["']/gi, html)) out.add(v);
  return out;
}

export function extractClassesFromJs(sources: string[]): Set<string> {
  const out = new Set<string>();
  for (const js of sources) {
    for (const v of matches(
      /classList\.(?:add|remove|toggle|contains)\s*\(\s*["']([^"']+)["']\s*\)/gi,
      js,
    ))
      out.add(v);
    for (const v of matches(/querySelector(?:All)?\s*\(\s*["']\.([a-zA-Z0-9_-]+)/gi, js))
      out.add(v);
    for (const v of matches(
      /(?:get|set)Attribute\s*\(\s*["']class["']\s*,?\s*["']?([^"')]+)?["']?\s*\)/gi,
      js,
    )) {
      words(v ?? "").forEach((c) => out.add(c));
    }
    for (const v of matches(/\.className\s*=\s*["']([^"']+)["']/gi, js))
      words(v).forEach((c) => out.add(c));
    for (const v of matches(/["']((?:is-|has-|js-)[a-zA-Z0-9_-]+)["']/gi, js)) out.add(v);
  }
  return out;
}

export interface UsageContext {
  classes: Set<string>;
  attributes: Set<string>;
  whitelist: string[];
}

export function isSelectorUsed(
  selector: string,
  ctx: Pick<UsageContext, "classes" | "attributes">,
): boolean {
  if (selector.includes("::") || selector.startsWith("@")) return true;
  if (/^[a-z]+$/i.test(selector) || /^[a-z]+:[a-z-]+$/i.test(selector)) return true;

  const ids = selector.match(/#([a-zA-Z0-9_-]+)/g);
  if (ids && !ids.every((id) => ctx.attributes.has(`id:${id.slice(1)}`))) return false;

  const attrs = selector.match(/\[([a-zA-Z-]+)(?:=["']([^"']+)["'])?\]/g);
  if (attrs) {
    const ok = attrs.every((a) => {
      const m = a.match(/\[([a-zA-Z-]+)(?:=["']([^"']+)["'])?\]/);
      return !m?.[2] || ctx.attributes.has(`${m[1]}:${m[2]}`); // 値なしは保守的に使用扱い
    });
    if (!ok) return false;
  }

  const classes = selector.match(/\.([a-zA-Z0-9_-]+)/g);
  if (!classes) return true;
  return classes.every((c) => ctx.classes.has(c.slice(1)));
}

export interface PartialRule {
  original: string;
  cleaned: string;
  removed: string[];
}
export interface CssAnalysis {
  total: number;
  unused: string[];
  partial: PartialRule[];
  protectedSelectors: string[];
  cleanedCss: string;
}

export function analyzeCss(css: string, ctx: UsageContext): CssAnalysis {
  const result: CssAnalysis = {
    total: 0,
    unused: [],
    partial: [],
    protectedSelectors: [],
    cleanedCss: "",
  };

  const filter = (nodes: CssNode[]): CssNode[] =>
    nodes.flatMap((node): CssNode[] => {
      if (node.kind === "at") {
        if (!node.children) return [node];
        const children = filter(node.children);
        return children.length ? [{ ...node, children }] : [];
      }
      result.total++;
      const selectors = node.selector
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const kept: string[] = [];
      const removed: string[] = [];
      for (const s of selectors) {
        if (ctx.whitelist.some((k) => s.includes(k))) {
          kept.push(s);
          if (!result.protectedSelectors.includes(s)) result.protectedSelectors.push(s);
        } else if (isSelectorUsed(s, ctx)) kept.push(s);
        else removed.push(s);
      }
      if (!kept.length) {
        result.unused.push(node.selector);
        return [];
      }
      if (removed.length) {
        result.partial.push({ original: node.selector, cleaned: kept.join(", "), removed });
        return [{ ...node, selector: kept.join(", ") }];
      }
      return [node];
    });

  result.cleanedCss = stringifyCss(filter(parseCss(css)));
  return result;
}

export interface ImageRef {
  path: string;
  name: string;
}
const norm = (p: string) => p.replace(/\\/g, "/").toLowerCase();

export function analyzeImages(html: string, css: string, images: ImageRef[]) {
  const fromHtml = matches(
    /(?:src|href)\s*=\s*["']([^"']*\.(?:jpe?g|png|gif|svg|webp))["']/gi,
    html,
  ).map(norm);
  const fromCss = matches(
    /url\s*\(\s*["']?([^"')]*\.(?:jpe?g|png|gif|svg|webp))["']?\s*\)/gi,
    css,
  ).map(norm);
  const used: (ImageRef & { usedIn: "HTML" | "CSS" | "HTML & CSS" })[] = [];
  const unused: ImageRef[] = [];
  for (const img of images) {
    const path = norm(img.path);
    const hit = (refs: string[]) =>
      refs.some((r) => r.includes(norm(img.name)) || path.includes(r));
    const h = hit(fromHtml);
    const c = hit(fromCss);
    if (h || c) used.push({ ...img, usedIn: h && c ? "HTML & CSS" : h ? "HTML" : "CSS" });
    else unused.push(img);
  }
  return { used, unused };
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function analyzeJsFiles<T extends { name: string }>(html: string, files: T[]) {
  const used: T[] = [];
  const unused: T[] = [];
  for (const f of files) {
    const re = new RegExp(`<script[^>]*src\\s*=\\s*["'][^"']*${escapeRe(f.name)}["'][^>]*>`, "i");
    (re.test(html) ? used : unused).push(f);
  }
  return { used, unused };
}

export const splitKeywords = (text: string): string[] =>
  text
    .split(/[\n,]/)
    .map((k) => k.trim())
    .filter(Boolean);
