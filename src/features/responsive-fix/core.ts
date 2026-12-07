export const WIDTHS = [1440, 1024, 768, 480, 375] as const;

export type Kind = "media" | "table" | "flex" | "box";
export interface Offender {
  s: string;
  kind: Kind;
}
export interface WidthResult {
  horizontalScroll: boolean;
  overflowing: Offender[];
  smallTargets: number;
  smallText: number;
  hasViewport: boolean;
}
export type ScanResult = Record<number, WidthResult>;
export type InspectFn = (doc: Document, w: number) => WidthResult;

/** inspect.page.js のソースから検査関数を生成する */
export const loadInspect = (src: string): InspectFn =>
  new Function(`${src};return inspect;`)() as InspectFn;

export const countIssues = (r: ScanResult): number =>
  Object.values(r).reduce((n, x) => n + (x.horizontalScroll ? 1 : 0) + x.overflowing.length, 0);

export const lacksViewport = (r: ScanResult): boolean =>
  Object.values(r).some((x) => !x.hasViewport);

const BASE = `/* Reflow */
*,*::before,*::after{box-sizing:border-box}
img,video,iframe,svg,canvas{max-width:100%;height:auto}
body{overflow-wrap:break-word}
pre{max-width:100%;overflow-x:auto}
`;

const RULES: Record<Kind, (s: string) => string[]> = {
  media: (s) => [`${s}{max-width:100%;height:auto}`],
  table: (s) => [`${s}{display:block;max-width:100%;overflow-x:auto}`],
  flex: (s) => [`${s}{flex-wrap:wrap}`, `${s}>*{max-width:100%}`],
  box: (s) => [`${s}{width:auto;max-width:100%;min-width:0}`],
};

/** 検出結果から追加CSSを生成する。first=true で共通ベースを含める */
export function generateCss(res: ScanResult, widths: readonly number[], first: boolean): string {
  let css = first ? BASE : "";
  if (first && widths.some((w) => w <= 768 && (res[w]?.smallTargets ?? 0) > 0)) {
    css += "@media (max-width:768px){button,input[type=submit]{min-height:44px}}\n";
  }
  for (const w of widths) {
    const seen = new Set<string>();
    const rules: string[] = [];
    for (const o of res[w]?.overflowing ?? []) {
      if (seen.has(o.s)) continue;
      seen.add(o.s);
      rules.push(...RULES[o.kind](o.s));
    }
    if (rules.length) css += `@media (max-width:${w}px){\n  ${rules.join("\n  ")}\n}\n`;
  }
  return css;
}

const VIEWPORT = '<meta name="viewport" content="width=device-width,initial-scale=1">';

/** fix=true のとき viewport meta と <style id="rfix"> を注入したHTMLを返す */
export function applyFix(html: string, css: string, fix: boolean): string {
  if (!fix) return html;
  let h = html;
  if (!/name=["']viewport/i.test(h)) {
    h = /<head[^>]*>/i.test(h) ? h.replace(/<head[^>]*>/i, (m) => m + VIEWPORT) : VIEWPORT + h;
  }
  if (css) {
    const tag = `<style id="rfix">${css}</style>`;
    h = /<\/head>/i.test(h) ? h.replace(/<\/head>/i, `${tag}</head>`) : h + tag;
  }
  return h;
}
