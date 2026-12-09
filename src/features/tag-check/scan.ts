export type IssueKind =
  | "unclosed"
  | "misnested"
  | "stray"
  | "voidEnd"
  | "unterminatedTag"
  | "unterminatedComment";

export interface Issue {
  kind: IssueKind;
  tag: string;
  line: number;
  closer?: string;
  endLine?: number;
}

export interface ScanResult {
  issues: Issue[];
  tagCount: number;
}

const VOID = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input",
  "keygen", "link", "meta", "param", "source", "track", "wbr",
]);

// HTML では閉じタグを省略してよい要素。閉じ忘れとして指摘しない
const OPTIONAL_END = new Set([
  "html", "head", "body", "p", "li", "dt", "dd", "tr", "td", "th",
  "thead", "tbody", "tfoot", "colgroup", "option", "optgroup", "rp", "rt",
]);

// 中身をタグとして読まない要素
const RAW_TEXT = new Set(["script", "style", "textarea", "title"]);

const TAG = /<(\/?)([A-Za-z][^\s/>]*)/y;

interface Open {
  name: string;
  line: number;
}

export function scanTags(html: string): ScanResult {
  const issues: Issue[] = [];
  const stack: Open[] = [];
  let tagCount = 0;

  let counted = 0;
  let line = 1;
  const lineAt = (index: number): number => {
    for (; counted < index; counted++) {
      if (html.charCodeAt(counted) === 10) line++;
    }
    return line;
  };

  let i = 0;
  while (i < html.length) {
    const lt = html.indexOf("<", i);
    if (lt === -1) break;

    if (html.startsWith("<!--", lt)) {
      const close = html.indexOf("-->", lt + 4);
      if (close === -1) {
        issues.push({ kind: "unterminatedComment", tag: "", line: lineAt(lt) });
        break;
      }
      i = close + 3;
      continue;
    }

    const next = html.charAt(lt + 1);
    if (next === "!" || next === "?") {
      const close = html.indexOf(">", lt + 2);
      if (close === -1) break;
      i = close + 1;
      continue;
    }

    TAG.lastIndex = lt;
    const m = TAG.exec(html);
    if (!m) {
      i = lt + 1;
      continue;
    }
    const nameEnd = TAG.lastIndex;
    const isEnd = m[1] === "/";
    const name = (m[2] ?? "").toLowerCase();

    let quote = "";
    let prev = "";
    let end = -1;
    for (let j = nameEnd; j < html.length; j++) {
      const c = html.charAt(j);
      if (quote) {
        if (c === quote) {
          quote = "";
          prev = c;
        }
        continue;
      }
      if ((c === '"' || c === "'") && prev === "=") {
        quote = c;
        continue;
      }
      if (c === ">") {
        end = j;
        break;
      }
      if (!/\s/.test(c)) prev = c;
    }
    const tagLine = lineAt(lt);
    if (end === -1) {
      issues.push({ kind: "unterminatedTag", tag: name, line: tagLine });
      break;
    }
    const selfClosing = end - 1 >= nameEnd && html.charAt(end - 1) === "/";
    i = end + 1;

    if (isEnd) {
      if (VOID.has(name)) {
        issues.push({ kind: "voidEnd", tag: name, line: tagLine });
        continue;
      }
      const idx = stack.map((s) => s.name).lastIndexOf(name);
      if (idx === -1) {
        issues.push({ kind: "stray", tag: name, line: tagLine });
        continue;
      }
      const skipped = stack.splice(idx + 1);
      stack.pop();
      for (const s of skipped) {
        if (OPTIONAL_END.has(s.name)) continue;
        issues.push({
          kind: "misnested",
          tag: s.name,
          line: s.line,
          closer: name,
          endLine: tagLine,
        });
      }
      continue;
    }

    tagCount++;
    if (VOID.has(name) || selfClosing) continue;
    stack.push({ name, line: tagLine });

    if (RAW_TEXT.has(name)) {
      const finder = new RegExp("</" + name + "(?=[\\s/>])", "gi");
      finder.lastIndex = i;
      const found = finder.exec(html);
      i = found ? found.index : html.length;
    }
  }

  for (const s of stack) {
    if (OPTIONAL_END.has(s.name)) continue;
    issues.push({ kind: "unclosed", tag: s.name, line: s.line });
  }

  issues.sort((a, b) => a.line - b.line);
  return { issues, tagCount };
}
