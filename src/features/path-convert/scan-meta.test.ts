import { describe, expect, it } from "vitest";
import { scanHtml, type Tag } from "./scan-html";
import { metaUrlAttr } from "./scan-meta";

const first = (html: string): Tag => {
  const [tag] = scanHtml(html).tags;
  if (!tag) throw new Error("no tag");
  return tag;
};

const content = (html: string) => metaUrlAttr(first(html))?.value ?? null;

describe("metaUrlAttr", () => {
  it.each<[string, string | null]>([
    ['<meta property="og:image" content="/a.png">', "/a.png"],
    ['<meta name="og:image" content="/a.png">', "/a.png"],
    ['<meta content="/a.png" property="og:image">', "/a.png"],
    ['<META PROPERTY="OG:IMAGE" CONTENT="/a.png">', "/a.png"],
    ["<meta property=' og:image ' content='/a.png'>", "/a.png"],
    ['<meta property="og:title" content="/a.png">', null],
    ['<meta property="og:url" content="https://example.com/">', null],
    ['<meta charset="utf-8">', null],
    ['<meta property="og:image">', null],
    ['<a property="og:image" content="/a.png">', null],
  ])("%s", (html, expected) => {
    expect(content(html)).toBe(expected);
  });

  it("returns the position of the content value", () => {
    const html = '<meta property="og:image" content="/a.png">';
    const attr = metaUrlAttr(first(html));
    expect(attr && html.slice(attr.start, attr.end)).toBe("/a.png");
  });
});
