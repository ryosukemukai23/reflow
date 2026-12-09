import type { Segment } from "../merge/hunks";
import { parseCss, stringifyCss, type CssNode } from "./css";

const normBody = (b: string) =>
  b
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .join("\n");
const selectorsOf = (s: string) =>
  s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

/** c が o から「セレクタを減らしただけ」のルールか */
function derivedFrom(o: CssNode, c: CssNode): boolean {
  if (o.kind === "rule" && c.kind === "rule") {
    const os = selectorsOf(o.selector);
    return (
      normBody(o.body) === normBody(c.body) && selectorsOf(c.selector).every((x) => os.includes(x))
    );
  }
  if (o.kind === "at" && c.kind === "at") return o.prelude === c.prelude;
  return false;
}

/**
 * 元の CSS の各ルールを、整理後の同じ位置のルールと突き合わせ、ルール単位で hunk にする。
 * 行単位の差分だと、隣り合う変更が空行でつながって1つの hunk になり、個別に選べないため
 */
export function buildCssReview(originalCss: string, cleanedCss: string): Segment[] {
  const orig = parseCss(originalCss);
  const cleaned = parseCss(cleanedCss);
  const segments: Segment[] = [];
  let index = 0;
  let j = 0;
  for (const o of orig) {
    const ou = stringifyCss([o]);
    const c = cleaned[j];
    if (c && stringifyCss([c]) === ou) {
      const last = segments[segments.length - 1];
      if (last?.kind === "same") last.lines.push(ou);
      else segments.push({ kind: "same", lines: [ou] });
      j++;
    } else if (c && derivedFrom(o, c)) {
      segments.push({ kind: "hunk", index: index++, dels: [ou], adds: [stringifyCss([c])] });
      j++;
    } else {
      segments.push({ kind: "hunk", index: index++, dels: [ou], adds: [] });
    }
  }
  if (j !== cleaned.length) {
    // 対応づけできないときは、全体を1つの変更として扱う（全部採用か全部却下）
    return [
      {
        kind: "hunk",
        index: 0,
        dels: orig.map((n) => stringifyCss([n])),
        adds: cleaned.map((n) => stringifyCss([n])),
      },
    ];
  }
  return segments;
}

/** accepted[i] が true なら i 番目の変更は整理後（採用）、false なら元のまま（却下）。未指定は採用 */
export function applyCssDecisions(segments: readonly Segment[], accepted: readonly boolean[]): string {
  const units: string[] = [];
  for (const seg of segments) {
    const picked =
      seg.kind === "same" ? seg.lines : (accepted[seg.index] ?? true) ? seg.adds : seg.dels;
    units.push(...picked);
  }
  return units.join("\n\n");
}
