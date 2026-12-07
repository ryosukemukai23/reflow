import { describe, expect, it } from "vitest";
import {
  analyzeCss,
  analyzeImages,
  analyzeJsFiles,
  extractAttributesFromHtml,
  extractClassesFromHtml,
  isSelectorUsed,
} from "./analyze";
npm run devimport { parseCss, stringifyCss } from "./css";
import { categorizeSelector, toScssFiles } from "./scss";

const ctx = (html: string, whitelist: string[] = []) => ({
  classes: extractClassesFromHtml(html),
  attributes: extractAttributesFromHtml(html),
  whitelist,
});

describe("parseCss", () => {
  it("@media 内のルールをネストごと保持する", () => {
    const nodes = parseCss("@media (max-width:600px){.a{color:red}}.b{margin:0}");
    expect(nodes).toHaveLength(2);
    expect(stringifyCss(nodes)).toContain("@media (max-width:600px) {\n  .a {");
  });
  it("コメントと @import を扱える", () => {
    const nodes = parseCss('/* c */@import "x.css";.a{b:c}');
    expect(nodes.map((n) => n.kind)).toEqual(["at", "rule"]);
  });
});

describe("isSelectorUsed", () => {
  const c = ctx('<div id="m" class="used"></div>');
  it("クラス・ID", () => {
    expect(isSelectorUsed(".used", c)).toBe(true);
    expect(isSelectorUsed(".gone", c)).toBe(false);
    expect(isSelectorUsed("#m", c)).toBe(true);
    expect(isSelectorUsed("#x", c)).toBe(false);
  });
  it("要素・擬似要素は使用扱い", () => {
    expect(isSelectorUsed("body", c)).toBe(true);
    expect(isSelectorUsed(".gone::after", c)).toBe(true);
  });
});

describe("analyzeCss", () => {
  const html = '<p class="a"></p>';
  it("未使用・部分削除・保護を判定する", () => {
    const r = analyzeCss(".a{x:1}.b{x:2}.a,.c{x:3}.swiper-x{x:4}", ctx(html, ["swiper"]));
    expect(r.total).toBe(4);
    expect(r.unused).toEqual([".b"]);
    expect(r.partial[0]?.removed).toEqual([".c"]);
    expect(r.protectedSelectors).toEqual([".swiper-x"]);
  });
  it("@media 内の未使用ルールを消しても media は残る", () => {
    const r = analyzeCss("@media (max-width:1px){.a{x:1}.b{x:2}}", ctx(html));
    expect(r.cleanedCss).toContain("@media");
    expect(r.cleanedCss).not.toContain(".b");
  });
});

describe("images / js", () => {
  it("使用・未使用画像を判定する", () => {
    const r = analyzeImages('<img src="img/a.png">', "", [
      { path: "img/a.png", name: "a.png" },
      { path: "img/b.png", name: "b.png" },
    ]);
    expect(r.used.map((i) => i.name)).toEqual(["a.png"]);
    expect(r.unused.map((i) => i.name)).toEqual(["b.png"]);
  });
  it("ファイル名の正規表現記号を安全に扱う", () => {
    const r = analyzeJsFiles('<script src="/js/a.min.js"></script>', [
      { name: "a.min.js" },
      { name: "aXmin.js" },
    ]);
    expect(r.used.map((f) => f.name)).toEqual(["a.min.js"]);
  });
});

describe("scss", () => {
  it("カテゴリ分類", () => {
    expect(categorizeSelector(".btn-primary")).toBe("object/_button.scss");
    expect(categorizeSelector("body")).toBe("base/_reset.scss");
    expect(categorizeSelector(".zzz")).toBe("base/_common.scss");
  });
  it("style.scss が @use で束ねる", () => {
    const f = toScssFiles(".btn{a:b}@media (max-width:1px){.btn{c:d}}");
    expect(f["object/_button.scss"]).toContain("@media");
    expect(f["style.scss"]).toContain('@use "object/button";');
  });
});
