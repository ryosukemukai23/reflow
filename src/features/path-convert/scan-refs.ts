import { HTML_URL_ATTRS, SRCSET_ATTR } from "./constants";
import { scanCss } from "./scan-css";
import type { HtmlScan } from "./scan-html";
import { metaUrlAttr } from "./scan-meta";
import { scanSrcset } from "./scan-srcset";
import type { Ref } from "./types";

const URL_ATTRS: readonly string[] = HTML_URL_ATTRS;

export type ScanRefsOptions = {
  inlineStyle: boolean;
};

export function scanRefs(html: string, scan: HtmlScan, opts: ScanRefsOptions): Ref[] {
  const refs: Ref[] = [];
  for (const tag of scan.tags) {
    for (const attr of tag.attrs) {
      if (URL_ATTRS.includes(attr.name)) {
        if (tag.name !== "base") {
          refs.push({ start: attr.start, end: attr.end, value: attr.value, source: "html", attr: attr.name });
        }
      } else if (attr.name === SRCSET_ATTR) {
        for (const u of scanSrcset(attr.value, attr.start)) {
          refs.push({ start: u.start, end: u.end, value: u.value, source: "html", attr: SRCSET_ATTR });
        }
      } else if (opts.inlineStyle && attr.name === "style") {
        refs.push(...shifted(scanCss(attr.value, "inline"), attr.start));
      }
    }
    const meta = metaUrlAttr(tag);
    if (meta) refs.push({ start: meta.start, end: meta.end, value: meta.value, source: "html", attr: meta.name });
  }
  if (opts.inlineStyle) {
    for (const block of scan.blocks) {
      if (block.name !== "style") continue;
      refs.push(...shifted(scanCss(html.slice(block.start, block.end), "inline"), block.start));
    }
  }
  return refs.sort((a, b) => a.start - b.start);
}

function shifted(refs: Ref[], by: number): Ref[] {
  return refs.map((r) => ({ ...r, start: r.start + by, end: r.end + by }));
}
