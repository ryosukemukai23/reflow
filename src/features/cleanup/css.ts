export type CssNode =
  | { kind: "rule"; selector: string; body: string }
  | { kind: "at"; prelude: string; body: string; children: CssNode[] | null };

const NESTED_AT = /^@(media|supports|layer|container)\b/i;

/** コメントを除去し、@media 等のネストを保ったままパースする */
export function parseCss(input: string): CssNode[] {
  const src = input.replace(/\/\*[\s\S]*?\*\//g, "");
  let i = 0;

  const block = (nested: boolean): CssNode[] => {
    const nodes: CssNode[] = [];
    while (i < src.length) {
      if (src[i] === "}") {
        i++;
        if (nested) return nodes;
        continue;
      }
      let j = i;
      while (j < src.length && !"{;}".includes(src[j] as string)) j++;
      const prelude = src.slice(i, j).trim();
      if (j >= src.length) break;
      if (src[j] === "}") {
        i = j;
        continue;
      }
      if (src[j] === ";") {
        if (prelude) nodes.push({ kind: "at", prelude, body: "", children: null });
        i = j + 1;
        continue;
      }
      i = j + 1;
      if (NESTED_AT.test(prelude)) {
        nodes.push({ kind: "at", prelude, body: "", children: block(true) });
        continue;
      }
      let depth = 1;
      let k = i;
      while (k < src.length && depth > 0) {
        if (src[k] === "{") depth++;
        else if (src[k] === "}") depth--;
        k++;
      }
      const body = src.slice(i, k - 1).trim();
      i = k;
      nodes.push(
        prelude.startsWith("@")
          ? { kind: "at", prelude, body, children: null }
          : { kind: "rule", selector: prelude, body },
      );
    }
    return nodes;
  };
  return block(false);
}

export function stringifyCss(nodes: CssNode[], indent = ""): string {
  const pad = indent + "  ";
  const bodyOf = (b: string) =>
    b
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => pad + l)
      .join("\n");
  return nodes
    .map((n) => {
      if (n.kind === "rule") return `${indent}${n.selector} {\n${bodyOf(n.body)}\n${indent}}`;
      if (n.children)
        return `${indent}${n.prelude} {\n${stringifyCss(n.children, pad)}\n${indent}}`;
      return n.body
        ? `${indent}${n.prelude} {\n${bodyOf(n.body)}\n${indent}}`
        : `${indent}${n.prelude};`;
    })
    .join("\n\n");
}
