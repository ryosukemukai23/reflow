import { parseCss, stringifyCss, type CssNode } from "./css";

const CATEGORIES: [RegExp, string][] = [
  [/^(html|body|\*)/, "base/_reset.scss"],
  [/header|top[-_]?bar/, "layout/_header.scss"],
  [/footer|bottom[-_]?bar/, "layout/_footer.scss"],
  [/main|content|container/, "layout/_main.scss"],
  [/sidebar|aside/, "layout/_sidebar.scss"],
  [/btn|button/, "object/_button.scss"],
  [/card/, "object/_card.scss"],
  [/form|input|select|textarea/, "object/_form.scss"],
  [/nav|menu/, "object/_nav.scss"],
  [/list|item/, "object/_list.scss"],
  [/section/, "object/_section.scss"],
  [/img|image|pic/, "object/_single_img.scss"],
  [/table|td|th|tr/, "object/_table.scss"],
  [/title|heading|h\d/, "object/_title.scss"],
  [/text[-_]?box/, "object/_text_box.scss"],
  [/text|txt|p\./, "object/_text.scss"],
  [/\.top[-_]|^\.home[-_]|^\.index[-_]/, "page/_top.scss"],
];
const FALLBACK = "base/_common.scss";

export function categorizeSelector(selector: string): string {
  const key = selector.toLowerCase().replace(/[:#.[\]]/g, "");
  return CATEGORIES.find(([re]) => re.test(key))?.[1] ?? FALLBACK;
}

const SECTIONS: [string, string][] = [
  ["Base", "base/"],
  ["Layout", "layout/"],
  ["Objects", "object/"],
  ["Pages", "page/"],
];

export function buildMainScss(files: Record<string, string>): string {
  const paths = Object.keys(files).sort();
  const parts = SECTIONS.map(([title, prefix]) => {
    const uses = paths
      .filter((p) => p.startsWith(prefix))
      .map((p) => `@use "${p.replace(/\/_/, "/").replace(/\.scss$/, "")}";`);
    return uses.length ? `// ${title}\n${uses.join("\n")}` : "";
  });
  return parts.filter(Boolean).join("\n\n") + "\n";
}

/** CSSをカテゴリ別のSCSSファイル群に分割する(@media は各ファイル内に保持) */
export function toScssFiles(css: string): Record<string, string> {
  const buckets = new Map<string, CssNode[]>();
  const add = (path: string, node: CssNode) =>
    buckets.set(path, [...(buckets.get(path) ?? []), node]);

  for (const node of parseCss(css)) {
    if (node.kind === "rule") add(categorizeSelector(node.selector), node);
    else if (node.children) {
      for (const child of node.children) {
        const path = child.kind === "rule" ? categorizeSelector(child.selector) : FALLBACK;
        add(path, { ...node, children: [child] });
      }
    } else add(FALLBACK, node);
  }
  const files: Record<string, string> = {};
  for (const [path, nodes] of buckets) files[path] = stringifyCss(nodes) + "\n";
  files["style.scss"] = buildMainScss(files);
  return files;
}
