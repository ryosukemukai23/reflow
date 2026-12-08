import type { Ref, RefSource } from "./types";

const IMPORT = /@import\s*["']/iy;
const URL_FN = /url\(\s*/iy;

export function scanCss(css: string, source: RefSource = "css"): Ref[] {
  const refs: Ref[] = [];
  let i = 0;
  while (i < css.length) {
    const c = css.charAt(i);
    if (c === "/" && css.charAt(i + 1) === "*") {
      const close = css.indexOf("*/", i + 2);
      i = close === -1 ? css.length : close + 2;
      continue;
    }
    if (c === '"' || c === "'") {
      i = skipString(css, i);
      continue;
    }
    if (c === "@") {
      IMPORT.lastIndex = i;
      const m = IMPORT.exec(css);
      if (m) {
        const start = i + m[0].length;
        const end = findClose(css, start, m[0].slice(-1));
        if (end !== -1) {
          refs.push({ start, end, value: css.slice(start, end), source, attr: "@import" });
          i = end + 1;
          continue;
        }
      }
    }
    if ((c === "u" || c === "U") && !/[\w-]/.test(css.charAt(i - 1))) {
      URL_FN.lastIndex = i;
      const m = URL_FN.exec(css);
      if (m) {
        const found = readUrl(css, i + m[0].length);
        if (found) {
          refs.push({ ...found, source, attr: "url" });
          i = found.end + 1;
          continue;
        }
      }
    }
    i++;
  }
  return refs;
}

function readUrl(css: string, pos: number): { start: number; end: number; value: string } | null {
  const q = css.charAt(pos);
  if (q === '"' || q === "'") {
    const start = pos + 1;
    const end = findClose(css, start, q);
    return end === -1 ? null : { start, end, value: css.slice(start, end) };
  }
  const close = css.indexOf(")", pos);
  if (close === -1) return null;
  let end = close;
  while (end > pos && /\s/.test(css.charAt(end - 1))) end--;
  const value = css.slice(pos, end);
  if (value === "" || /[\s"'(]/.test(value)) return null;
  return { start: pos, end, value };
}

function findClose(css: string, from: number, quote: string): number {
  for (let j = from; j < css.length; j++) {
    const c = css.charAt(j);
    if (c === "\\") j++;
    else if (c === quote) return j;
    else if (c === "\n") return -1;
  }
  return -1;
}

function skipString(css: string, i: number): number {
  const end = findClose(css, i + 1, css.charAt(i));
  return end === -1 ? i + 1 : end + 1;
}
