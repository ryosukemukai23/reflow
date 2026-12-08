import { describe, expect, it } from "vitest";
import { scanHtml } from "./scan-html";
import { scanRefs } from "./scan-refs";

const run = (html: string, inlineStyle = true) => scanRefs(html, scanHtml(html), { inlineStyle });
const values = (html: string, inlineStyle = true) => run(html, inlineStyle).map((r) => r.value);

describe("scanRefs attributes", () => {
  it("collects href, src, srcset, poster and action in document order", () => {
    const html =
      '<a href="a.html"><img src="b.png" srcset="b.png 1x, c.png 2x"><video poster="p.jpg"></video><form action="/post"></form>';
    const refs = run(html);
    expect(refs.map((r) => r.value)).toEqual(["a.html", "b.png", "b.png", "c.png", "p.jpg", "/post"]);
    expect(refs.map((r) => r.attr)).toEqual(["href", "src", "srcset", "srcset", "poster", "action"]);
    expect(refs.every((r) => r.source === "html")).toBe(true);
  });

  it("collects link href and script src", () => {
    expect(values('<link rel="stylesheet" href="s.css"><script src="a.js"></script>')).toEqual(["s.css", "a.js"]);
  });

  it("collects og:image content only", () => {
    const html = '<meta property="og:image" content="/og.png"><meta property="og:title" content="t">';
    const refs = run(html);
    expect(refs.map((r) => r.value)).toEqual(["/og.png"]);
    expect(refs.map((r) => r.attr)).toEqual(["content"]);
  });

  it("ignores the href of a base tag", () => {
    expect(values('<base href="/x/"><a href="a">')).toEqual(["a"]);
  });

  it("ignores tags inside script bodies and comments", () => {
    expect(values(`<script>var a="<img src='x'>";</script><!-- <a href="z"> --><img src="y">`)).toEqual(["y"]);
  });

  it("collects nothing from plain text", () => {
    expect(values("")).toEqual([]);
    expect(values("<p>hello</p>")).toEqual([]);
  });
});

describe("scanRefs inline style", () => {
  it("collects url() in style attributes and style blocks when enabled", () => {
    const html = '<div style="background:url(a.png)"></div><style>@import "b.css";x{background:url(c.png)}</style>';
    const refs = run(html);
    expect(refs.map((r) => r.value)).toEqual(["a.png", "b.css", "c.png"]);
    expect(refs.map((r) => r.attr)).toEqual(["url", "@import", "url"]);
    expect(refs.every((r) => r.source === "inline")).toBe(true);
  });

  it("collects none of them when disabled", () => {
    const html = '<div style="background:url(a.png)"></div><style>x{background:url(c.png)}</style><img src="d.png">';
    expect(values(html, false)).toEqual(["d.png"]);
  });
});

describe("scanRefs positions", () => {
  it("returns positions that slice back to the value", () => {
    const html =
      '<a href="a.html"><img srcset="b.png 1x,c.png 2x" style="background:url(d.png)"></a><style>x{background:url(e.png)}</style>';
    const refs = run(html);
    expect(refs.map((r) => html.slice(r.start, r.end))).toEqual(["a.html", "b.png", "c.png", "d.png", "e.png"]);
    expect(refs.map((r) => r.value)).toEqual(["a.html", "b.png", "c.png", "d.png", "e.png"]);
  });

  it("returns refs sorted by position", () => {
    const html = '<style>x{background:url(a.png)}</style><img src="b.png"><div style="background:url(c.png)">';
    const starts = run(html).map((r) => r.start);
    expect(starts).toEqual([...starts].sort((a, b) => a - b));
    expect(values(html)).toEqual(["a.png", "b.png", "c.png"]);
  });
});


describe("scanRefs absolute refs", () => {
  it("marks canonical href as forceAbsolute", () => {
    const refs = run(
      '<link rel="canonical" href="https://example.com/about/">',
    );

    expect(refs).toHaveLength(1);
    expect(refs[0]).toMatchObject({
      value: "https://example.com/about/",
      attr: "href",
      forceAbsolute: true,
    });
  });

  it("marks canonical href regardless of attribute order and case", () => {
    const refs = run(
      '<LINK HREF="/about/" REL="alternate canonical">',
    );

    expect(refs).toHaveLength(1);
    expect(refs[0].forceAbsolute).toBe(true);
  });

  it("does not mark non-canonical link href", () => {
    const refs = run(
      '<link rel="stylesheet" href="/style.css">',
    );

    expect(refs[0].forceAbsolute).toBeUndefined();
  });

  it("marks og:image as forceAbsolute", () => {
    const refs = run(
      '<meta property="og:image" content="/images/og.png">',
    );

    expect(refs).toHaveLength(1);
    expect(refs[0]).toMatchObject({
      value: "/images/og.png",
      attr: "content",
      forceAbsolute: true,
    });
  });

  it("does not mark other meta URLs as forceAbsolute", () => {
    const refs = run(
      '<meta property="og:title" content="title"><meta property="og:url" content="/page/">',
    );

    expect(refs.every((ref) => !ref.forceAbsolute)).toBe(true);
  });

  it("keeps canonical and og:image positions", () => {
    const html =
      '<link rel="canonical" href="/page/"><meta property="og:image" content="/og.png">';

    const refs = run(html);

    expect(
      refs.map((ref) => html.slice(ref.start, ref.end)),
    ).toEqual(["/page/", "/og.png"]);
  });
});
