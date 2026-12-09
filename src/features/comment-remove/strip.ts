export type CommentLang = "js" | "clike" | "php" | "python" | "ruby" | "html" | "css";

export const COMMENT_LANGS: readonly CommentLang[] = [
  "js",
  "clike",
  "php",
  "python",
  "ruby",
  "html",
  "css",
];

export interface StripResult {
  output: string;
  removed: number;
}

interface Rules {
  line: readonly string[];
  block: boolean;
  quotes: string;
  multiline: string;
  triple: string;
  regex: boolean;
  pyDoc: boolean;
  rubyBlock: boolean;
  phpAttr: boolean;
}

const BASE: Rules = {
  line: [],
  block: false,
  quotes: "'\"",
  multiline: "",
  triple: "",
  regex: false,
  pyDoc: false,
  rubyBlock: false,
  phpAttr: false,
};

const RULES: Record<Exclude<CommentLang, "html">, Rules> = {
  js: { ...BASE, line: ["//"], block: true, quotes: "'\"`", multiline: "`", regex: true },
  clike: { ...BASE, line: ["//"], block: true, triple: '"' },
  php: { ...BASE, line: ["//", "#"], block: true, multiline: "'\"", phpAttr: true },
  python: { ...BASE, line: ["#"], triple: "'\"", pyDoc: true },
  ruby: { ...BASE, line: ["#"], multiline: "'\"", rubyBlock: true },
  css: { ...BASE, block: true },
};

// 出力を組み立てる。コメントを消した行を覚えておき、最後に空になった行を落とす
class Builder {
  text = "";
  line = 0;
  lastSig = "";
  removed = 0;
  touched = new Set<number>();

  add(s: string): void {
    this.text += s;
    for (const c of s) {
      if (c === "\n") this.line++;
      else if (c.trim() !== "") this.lastSig = c;
    }
  }

  mark(): void {
    this.touched.add(this.line);
    this.removed++;
  }

  lineText(): string {
    return this.text.slice(this.text.lastIndexOf("\n") + 1);
  }

  finish(): string {
    const kept: string[] = [];
    this.text.split("\n").forEach((l, idx) => {
      if (!this.touched.has(idx)) {
        kept.push(l);
        return;
      }
      const trimmed = l.trimEnd();
      if (trimmed !== "") kept.push(trimmed);
    });
    return kept.join("\n");
  }
}

const REGEX_PREV = "(,=:[!&|?{};+-*%<>~^";

function regexEnd(src: string, i: number): number {
  let inClass = false;
  for (let j = i + 1; j < src.length; j++) {
    const c = src.charAt(j);
    if (c === "\n") return -1;
    if (c === "\\") {
      j++;
      continue;
    }
    if (inClass) {
      if (c === "]") inClass = false;
      continue;
    }
    if (c === "[") inClass = true;
    else if (c === "/") return j + 1;
  }
  return -1;
}

function stringEnd(src: string, i: number, q: string, multiline: boolean): number {
  let j = i + 1;
  while (j < src.length) {
    const c = src.charAt(j);
    if (c === "\\") {
      j += 2;
      continue;
    }
    if (c === q) return j + 1;
    if (c === "\n" && !multiline) return j;
    j++;
  }
  return src.length;
}

function tripleEnd(src: string, i: number, q: string): number {
  const t = q.repeat(3);
  let j = i + 3;
  while (j < src.length) {
    if (src.charAt(j) === "\\") {
      j += 2;
      continue;
    }
    if (src.startsWith(t, j)) return j + 3;
    j++;
  }
  return src.length;
}

function stripCode(src: string, r: Rules): Builder {
  const b = new Builder();
  const n = src.length;
  let i = 0;
  while (i < n) {
    const c = src.charAt(i);

    if (r.rubyBlock && c === "=" && (i === 0 || src.charAt(i - 1) === "\n") && src.startsWith("=begin", i)) {
      const end = src.indexOf("\n=end", i);
      b.mark();
      if (end === -1) i = n;
      else {
        const nl = src.indexOf("\n", end + 1);
        i = nl === -1 ? n : nl;
      }
      continue;
    }

    if (r.block && src.startsWith("/*", i)) {
      const end = src.indexOf("*/", i + 2);
      b.mark();
      i = end === -1 ? n : end + 2;
      continue;
    }

    const marker = r.line.find((m) => src.startsWith(m, i));
    if (marker && !(r.phpAttr && marker === "#" && src.charAt(i + 1) === "[")) {
      const nl = src.indexOf("\n", i);
      b.mark();
      i = nl === -1 ? n : nl;
      continue;
    }

    if (r.pyDoc && (c === '"' || c === "'") && src.startsWith(c.repeat(3), i) && b.lineText().trim() === "") {
      const end = tripleEnd(src, i, c);
      const nl = src.indexOf("\n", end);
      if (src.slice(end, nl === -1 ? n : nl).trim() === "") {
        b.mark();
        i = end;
        continue;
      }
    }

    if (r.quotes.includes(c)) {
      const end =
        r.triple.includes(c) && src.startsWith(c.repeat(3), i)
          ? tripleEnd(src, i, c)
          : stringEnd(src, i, c, r.multiline.includes(c));
      b.add(src.slice(i, end));
      i = end;
      continue;
    }

    if (c === "\\") {
      b.add(src.slice(i, i + 2));
      i += 2;
      continue;
    }

    if (r.regex && c === "/" && (b.lastSig === "" || REGEX_PREV.includes(b.lastSig))) {
      const end = regexEnd(src, i);
      if (end !== -1) {
        b.add(src.slice(i, end));
        i = end;
        continue;
      }
    }

    b.add(c);
    i++;
  }
  return b;
}

function stripHtml(src: string): Builder {
  const b = new Builder();
  const n = src.length;
  let i = 0;
  while (i < n) {
    const lt = src.indexOf("<", i);
    if (lt === -1) {
      b.add(src.slice(i));
      break;
    }
    b.add(src.slice(i, lt));

    if (src.startsWith("<!--", lt)) {
      const end = src.indexOf("-->", lt + 4);
      const stop = end === -1 ? n : end + 3;
      const body = src.slice(lt, stop);
      if (/^<!--(\[if\b|<!\[endif\]|\[endif\])/i.test(body)) b.add(body);
      else b.mark();
      i = stop;
      continue;
    }

    const m = /^<(script|style|textarea)(?=[\s/>])/i.exec(src.slice(lt, lt + 12));
    if (m) {
      const closer = new RegExp("</" + (m[1] ?? "") + "(?=[\\s/>])", "gi");
      closer.lastIndex = lt + 1;
      const found = closer.exec(src);
      const stop = found ? found.index : n;
      b.add(src.slice(lt, stop));
      i = stop;
      continue;
    }

    b.add("<");
    i = lt + 1;
  }
  return b;
}

export function stripComments(code: string, lang: CommentLang): StripResult {
  const crlf = code.includes("\r\n");
  const src = code.replace(/\r\n/g, "\n");
  const b = lang === "html" ? stripHtml(src) : stripCode(src, RULES[lang]);
  const out = b.finish();
  return { output: crlf ? out.replace(/\n/g, "\r\n") : out, removed: b.removed };
}
