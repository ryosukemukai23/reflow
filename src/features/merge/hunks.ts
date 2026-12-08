import type { DiffOp } from "./diff";

export type Hunk = { kind: "hunk"; index: number; adds: string[]; dels: string[] };
export type Segment = { kind: "same"; lines: string[] } | Hunk;

/** 差分を、変更のない行のまとまりと、連続する変更（hunk）に分ける。hunk の index は先頭から 0,1,2… */
export function toSegments(ops: readonly DiffOp[]): Segment[] {
  const out: Segment[] = [];
  let index = 0;
  for (const op of ops) {
    const last = out[out.length - 1];
    if (op.type === "same") {
      if (last?.kind === "same") last.lines.push(op.text);
      else out.push({ kind: "same", lines: [op.text] });
      continue;
    }
    let hunk: Hunk;
    if (last?.kind === "hunk") hunk = last;
    else {
      hunk = { kind: "hunk", index: index++, adds: [], dels: [] };
      out.push(hunk);
    }
    (op.type === "add" ? hunk.adds : hunk.dels).push(op.text);
  }
  return out;
}

export const countHunks = (segments: readonly Segment[]): number =>
  segments.filter((s) => s.kind === "hunk").length;

/** accepted[i] が true なら i 番目の hunk は after 側（採用）、false なら before 側（却下）。未指定は採用 */
export function applyDecisions(segments: readonly Segment[], accepted: readonly boolean[]): string {
  const lines: string[] = [];
  for (const seg of segments) {
    const picked =
      seg.kind === "same" ? seg.lines : (accepted[seg.index] ?? true) ? seg.adds : seg.dels;
    for (const line of picked) lines.push(line);
  }
  return lines.join("\n");
}
