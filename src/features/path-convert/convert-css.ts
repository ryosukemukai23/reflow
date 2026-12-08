import { applyEdits } from "./apply-edits";
import type { ConvertFileResult } from "./convert-file";
import { convertRef } from "./convert-ref";
import { scanCss } from "./scan-css";
import type { Change, ConvertOptions, Edit } from "./types";

export function convertCssFile(
  css: string,
  file: string,
  opts: ConvertOptions,
  onTarget?: (target: string) => void,
): ConvertFileResult {
  const edits: Edit[] = [];
  const changes: Change[] = [];
  const counts = { html: 0, css: 0, inline: 0, total: 0 };

  for (const ref of scanCss(css)) {
    const out = convertRef(ref.value, file, opts, { onTarget });
    if (out === null) continue;
    edits.push({ start: ref.start, end: ref.end, text: out });
    changes.push({ file, source: ref.source, before: ref.value, after: out });
    counts.css += 1;
    counts.total += 1;
  }

  return { text: applyEdits(css, edits), changes, warnings: [], counts };
}
