export type DiffOp = { type: "same" | "add" | "del"; text: string };

const lines = (s: string) => (s === "" ? [] : s.split(/\r?\n/));

/** 行単位のLCS差分。共通の先頭・末尾を先に除いて計算量を抑える */
export function diffLines(before: string, after: string): DiffOp[] {
  const a = lines(before);
  const b = lines(after);
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let tail = 0;
  while (
    tail < a.length - head &&
    tail < b.length - head &&
    a[a.length - 1 - tail] === b[b.length - 1 - tail]
  )
    tail++;
  const x = a.slice(head, a.length - tail);
  const y = b.slice(head, b.length - tail);

  const w = y.length + 1;
  const dp = new Uint32Array((x.length + 1) * w);
  for (let i = x.length - 1; i >= 0; i--) {
    for (let j = y.length - 1; j >= 0; j--) {
      dp[i * w + j] =
        x[i] === y[j]
          ? (dp[(i + 1) * w + j + 1] as number) + 1
          : Math.max(dp[(i + 1) * w + j] as number, dp[i * w + j + 1] as number);
    }
  }
  const ops: DiffOp[] = a.slice(0, head).map((text) => ({ type: "same", text }));
  let i = 0;
  let j = 0;
  while (i < x.length || j < y.length) {
    if (i < x.length && j < y.length && x[i] === y[j]) {
      ops.push({ type: "same", text: x[i] as string });
      i++;
      j++;
    } else if (
      j < y.length &&
      (i === x.length || (dp[i * w + j + 1] as number) >= (dp[(i + 1) * w + j] as number))
    )
      ops.push({ type: "add", text: y[j++] as string });
    else ops.push({ type: "del", text: x[i++] as string });
  }
  return ops.concat(a.slice(a.length - tail).map((text) => ({ type: "same" as const, text })));
}

export const diffStats = (ops: DiffOp[]) => ({
  added: ops.filter((o) => o.type === "add").length,
  removed: ops.filter((o) => o.type === "del").length,
});
