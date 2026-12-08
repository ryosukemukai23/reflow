import { describe, expect, it } from "vitest";
import { convertHtmlFile } from "./convert-file";
import type { ConvertOptions } from "./types";

const base: ConvertOptions = {
  format: "rootRelative",
  origin: "https://example.com",
  ownHosts: ["example.com"],
  basePath: "",
  indexMode: "file",
  convertInlineStyle: false,
};

const FILE = "about/index.html";

describe("convertHtmlFile", () => {
  it("相対参照を rootRelative に変換し、件数を返す", () => {
    const html = '<link rel="stylesheet" href="../css/style.css"><img src="../img/a.png">';
    const r = convertHtmlFile(html, FILE, base);
    expect(r.text).toContain('href="/css/style.css"');
    expect(r.text).toContain('src="/img/a.png"');
    expect(r.counts).toEqual({ html: 2, css: 0, inline: 0, total: 2 });
    expect(r.changes).toHaveLength(2);
    expect(r.changes[0]).toMatchObject({ file: FILE, source: "html", before: "../css/style.css", after: "/css/style.css" });
  });

  it("外部URL・mailto・ハッシュだけの参照は変更しない", () => {
    const html = '<a href="https://other.example/x">a</a><a href="mailto:a@b.c">b</a><a href="#top">c</a>';
    const r = convertHtmlFile(html, FILE, base);
    expect(r.text).toBe(html);
    expect(r.changes).toEqual([]);
    expect(r.counts.total).toBe(0);
  });

  it("クエリとハッシュを保つ", () => {
    const r = convertHtmlFile('<link href="../css/a.css?v=1#x">', FILE, base);
    expect(r.text).toContain('href="/css/a.css?v=1#x"');
  });

  it("canonical は出力形式に関係なく絶対URLにする", () => {
    const r = convertHtmlFile('<link rel="canonical" href="/about/page.html">', FILE, base);
    expect(r.text).toContain('href="https://example.com/about/page.html"');
  });

  it("og:image の content を絶対URLにする", () => {
    const r = convertHtmlFile('<meta property="og:image" content="/img/og.png">', FILE, base);
    expect(r.text).toContain('content="https://example.com/img/og.png"');
  });

  it("origin が空なら canonical は変換しない", () => {
    const html = '<link rel="canonical" href="/about/page.html">';
    const r = convertHtmlFile(html, FILE, { ...base, origin: "" });
    expect(r.text).toBe(html);
    expect(r.counts.total).toBe(0);
  });

  it("srcset の各URLを変換する", () => {
    const r = convertHtmlFile('<img srcset="../img/a.png 1x, ../img/b.png 2x">', FILE, base);
    expect(r.text).toContain("/img/a.png 1x");
    expect(r.text).toContain("/img/b.png 2x");
    expect(r.counts.total).toBe(2);
  });

  it("convertInlineStyle が true のとき style の url() を変換し inline に数える", () => {
    const html = '<div style="background:url(../img/a.png)"></div>';
    const off = convertHtmlFile(html, FILE, base);
    expect(off.text).toBe(html);
    const on = convertHtmlFile(html, FILE, { ...base, convertInlineStyle: true });
    expect(on.text).toContain("url(/img/a.png)");
    expect(on.counts.inline).toBe(1);
  });

  it("base タグと条件付きコメントを警告する", () => {
    const html = '<base href="/x/"><!--[if IE]><link href="../a.css"><![endif]-->';
    const r = convertHtmlFile(html, FILE, base);
    expect(r.warnings.map((w) => w.code).sort()).toEqual(["baseTag", "conditionalComment"]);
  });

  it("同じ入力を2回変換しても結果が変わらない", () => {
    const html = '<link rel="stylesheet" href="../css/style.css">';
    const once = convertHtmlFile(html, FILE, base);
    const twice = convertHtmlFile(once.text, FILE, base);
    expect(twice.text).toBe(once.text);
  });
});
