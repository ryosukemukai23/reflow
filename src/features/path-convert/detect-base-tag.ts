import type { HtmlScan } from "./scan-html";

export function hasBaseHref(scan: HtmlScan): boolean {
  return scan.tags.some((t) => t.name === "base" && t.attrs.some((a) => a.name === "href"));
}
