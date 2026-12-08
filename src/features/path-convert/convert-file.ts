import { convertRef } from "./convert-ref";
import { hasBaseHref } from "./detect-base-tag";
import { hasConditionalRefs } from "./detect-conditional";
import { applyEdits } from "./apply-edits";
import { scanHtml } from "./scan-html";
import { scanRefs } from "./scan-refs";
import type { Change, ConvertOptions, ConvertResult, Edit, Warning } from "./types";

export type ConvertFileResult = ConvertResult & { text: string };

export function convertHtmlFile(
  html: string,
  file: string,
  opts: ConvertOptions,
  onTarget?: (target: string) => void,
): ConvertFileResult {
  const scan = scanHtml(html);
  const refs = scanRefs(html, scan, { inlineStyle: opts.convertInlineStyle });

  const edits: Edit[] = [];
  const changes: Change[] = [];
  const counts = { html: 0, css: 0, inline: 0, total: 0 };

  for (const ref of refs) {
    const out = convertRef(ref.value, file, opts, {
      ...(ref.forceAbsolute ? { forceAbsolute: true } : {}),
      onTarget,
    });
    if (out === null) continue;
    edits.push({ start: ref.start, end: ref.end, text: out });
    changes.push({ file, source: ref.source, before: ref.value, after: out });
    counts[ref.source] += 1;
    counts.total += 1;
  }

  const warnings: Warning[] = [];
  if (hasBaseHref(scan)) warnings.push({ code: "baseTag", file });
  if (hasConditionalRefs(html)) warnings.push({ code: "conditionalComment", file });

  return { text: applyEdits(html, edits), changes, warnings, counts };
}
