import { HTML_URL_ATTRS, SRCSET_ATTR } from "./constants";
import { scanCss } from "./scan-css";
import type { HtmlScan, Tag } from "./scan-html";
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
    const canonical = isCanonicalLink(tag);

    for (const attr of tag.attrs) {
      if (URL_ATTRS.includes(attr.name)) {
        if (tag.name !== "base") {
          refs.push({
            start: attr.start,
            end: attr.end,
            value: attr.value,
            source: "html",
            attr: attr.name,
            ...(canonical && attr.name === "href" ? { forceAbsolute: true } : {}),
          });
        }
      } else if (attr.name === SRCSET_ATTR) {
        for (const u of scanSrcset(attr.value, attr.start)) {
          refs.push({
            start: u.start,
            end: u.end,
            value: u.value,
            source: "html",
            attr: SRCSET_ATTR,
          });
        }
      } else if (opts.inlineStyle && attr.name === "style") {
        refs.push(...shifted(scanCss(attr.value, "inline"), attr.start));
      }
    }

    const meta = metaUrlAttr(tag);

    if (meta) {
      refs.push({
        start: meta.start,
        end: meta.end,
        value: meta.value,
        source: "html",
        attr: meta.name,
        ...(isOgImageMeta(tag) ? { forceAbsolute: true } : {}),
      });
    }
  }

  if (opts.inlineStyle) {
    for (const block of scan.blocks) {
      if (block.name !== "style") continue;
      refs.push(...shifted(scanCss(html.slice(block.start, block.end), "inline"), block.start));
    }
  }

  return refs.sort((a, b) => a.start - b.start);
}

function isCanonicalLink(tag: Tag): boolean {
  if (tag.name !== "link") return false;

  const rel = tag.attrs.find((attr) => attr.name === "rel")?.value ?? "";

  return rel
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .includes("canonical");
}

function isOgImageMeta(tag: Tag): boolean {
  if (tag.name !== "meta") return false;

  return tag.attrs.some(
    (attr) =>
      (attr.name === "property" || attr.name === "name") &&
      attr.value.trim().toLowerCase() === "og:image",
  );
}

function shifted(refs: Ref[], by: number): Ref[] {
  return refs.map((r) => ({
    ...r,
    start: r.start + by,
    end: r.end + by,
  }));
}
