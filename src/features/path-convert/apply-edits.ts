import type { Edit } from "./types";

export function applyEdits(text: string, edits: readonly Edit[]): string {
  const sorted = [...edits].sort((a, b) => b.start - a.start);
  let out = text;
  let limit = text.length;
  for (const e of sorted) {
    if (e.start < 0 || e.end < e.start || e.end > limit) throw new Error("invalid edit range");
    out = out.slice(0, e.start) + e.text + out.slice(e.end);
    limit = e.start;
  }
  return out;
}
