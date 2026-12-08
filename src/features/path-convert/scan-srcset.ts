export type SrcsetUrl = {
  start: number;
  end: number;
  value: string;
};

export function scanSrcset(value: string, base = 0): SrcsetUrl[] {
  const out: SrcsetUrl[] = [];
  const n = value.length;
  let i = 0;
  while (i < n) {
    while (i < n && /[\s,]/.test(value.charAt(i))) i++;
    if (i >= n) break;
    const start = i;
    while (i < n && !/\s/.test(value.charAt(i))) i++;
    let end = i;
    while (end > start && value.charAt(end - 1) === ",") end--;
    if (end > start) out.push({ start: base + start, end: base + end, value: value.slice(start, end) });
    if (end === i) i = skipDescriptor(value, i);
  }
  return out;
}

function skipDescriptor(value: string, from: number): number {
  let depth = 0;
  let i = from;
  while (i < value.length) {
    const c = value.charAt(i);
    if (c === "(") depth++;
    else if (c === ")" && depth > 0) depth--;
    else if (c === "," && depth === 0) break;
    i++;
  }
  return i;
}
