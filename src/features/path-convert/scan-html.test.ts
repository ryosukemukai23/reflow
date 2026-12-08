import { describe, expect, it } from "vitest";
import { scanHtml } from "./scan-html";

const summary = (html: string) =>
  scanHtml(html).tags.map((t) => [t.name, ...t.attrs.map((a) => `${a.name}=${a.value}`)]);

describe("scanHtml tags", () => {
  it.each<[string, string, string[][]]>([
    ["double quotes", '<a href="a.html">x</a>', [["a", "href=a.html"]]],
    ["single quotes", "<img src='a.png'>", [["img", "src=a.png"]]],
    ["unquoted", "<a href=/a/b.html>x</a>", [["a", "href=/a/b.html"]]],
    ["uppercase", '<A HREF="a.html">', [["a", "href=a.html"]]],
    ["spaces around equals", '<a href = "a.html">', [["a", "href=a.html"]]],
    ["newlines", '<img\n src="a.png"\n alt="x">', [["img", "src=a.png", "alt=x"]]],
    ["self closing", '<img src="a.png"/>', [["img", "src=a.png"]]],
    ["valueless attribute", '<input disabled src="a.png">', [["input", "disabled=", "src=a.png"]]],
    ["gt inside value", '<a title="a>b" href="c">', [["a", "title=a>b", "href=c"]]],
    ["lt in text", '1 < 2 <a href="x">', [["a", "href=x"]]],
    ["comment", '<!-- <a href="x"> --><a href="y">', [["a", "href=y"]]],
    ["doctype", '<!DOCTYPE html><a href="a">', [["a", "href=a"]]],
    ["closing tags", '</a><a href="a"></a>', [["a", "href=a"]]],
    ["script body", `<script src="a.js">var s="<a href='x'>";</script><a href="y">`, [["script", "src=a.js"], ["a", "href=y"]]],
    ["script close uppercase", '<script>x</SCRIPT ><a href="y">', [["script"], ["a", "href=y"]]],
    ["title body", '<title><a href="x"></title><a href="y">', [["title"], ["a", "href=y"]]],
    ["unterminated tag", '<a href="x"><a href="y"', [["a", "href=x"]]],
    ["unterminated quote", '<a href="x"><a href="y>', [["a", "href=x"]]],
    ["empty", "", []],
  ])("%s", (_label, html, expected) => {
    expect(summary(html)).toEqual(expected);
  });
});

describe("scanHtml positions", () => {
  it("returns value positions that slice back to the value", () => {
    const html = `<a href="a.html" data-x='b c' y=d>t</a>`;
    const attrs = scanHtml(html).tags.flatMap((t) => t.attrs);
    expect(attrs.map((a) => html.slice(a.start, a.end))).toEqual(["a.html", "b c", "d"]);
    expect(attrs.map((a) => a.quoted)).toEqual([true, true, false]);
  });

  it("returns tag ranges", () => {
    const html = 'xx<a href="a">yy<img src="b">';
    const ranges = scanHtml(html).tags.map((t) => html.slice(t.start, t.end));
    expect(ranges).toEqual(['<a href="a">', '<img src="b">']);
  });

  it("reports raw text blocks with their ranges", () => {
    const html = "<style>a{background:url(x.png)}</style><p>t</p><script>var a=1;</script>";
    const blocks = scanHtml(html).blocks.map((b) => [b.name, html.slice(b.start, b.end)]);
    expect(blocks).toEqual([
      ["style", "a{background:url(x.png)}"],
      ["script", "var a=1;"],
    ]);
  });

  it("runs an unclosed block to the end of the text", () => {
    const html = "<style>a{color:red}";
    const blocks = scanHtml(html).blocks.map((b) => html.slice(b.start, b.end));
    expect(blocks).toEqual(["a{color:red}"]);
  });
});
