import { shellQuote } from "@/features/clone/command";
import { DEFAULT_PAGES, MAX_PAGES, MIN_DELAY } from "./rules";

export type SitemapError =
  | "sitemap.errUrl"
  | "sitemap.errPages"
  | "sitemap.errDelay"
  | "sitemap.errBase";

export interface SitemapInput {
  url: string;
  pages: number;
  delay: number;
  base: string;
  compare: boolean;
}

export const SITEMAP_DEFAULTS: SitemapInput = {
  url: "",
  pages: DEFAULT_PAGES,
  delay: MIN_DELAY,
  base: "",
  compare: true,
};

function isHttp(raw: string): boolean {
  try {
    return /^https?:$/.test(new URL(raw).protocol);
  } catch {
    return false;
  }
}

export function validateSitemap(i: SitemapInput): SitemapError | null {
  if (!isHttp(i.url)) return "sitemap.errUrl";
  if (!Number.isInteger(i.pages) || i.pages < 1 || i.pages > MAX_PAGES) return "sitemap.errPages";
  if (!Number.isFinite(i.delay) || i.delay < MIN_DELAY || i.delay > 600) return "sitemap.errDelay";
  if (i.base && !isHttp(i.base)) return "sitemap.errBase";
  return null;
}

export function buildSitemapCommand(i: SitemapInput): string {
  const parts = [
    "npm run sitemap --",
    shellQuote(i.url),
    "--pages " + i.pages,
    "--delay " + i.delay,
  ];
  if (i.base) parts.push("--base " + shellQuote(i.base));
  if (!i.compare) parts.push("--no-compare");
  return parts.join(" ");
}
