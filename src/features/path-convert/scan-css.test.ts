import { describe, expect, it } from "vitest";
import { scanCss } from "./scan-css";

const values = (css: string) => scanCss(css).map((r) => r.value);

describe("scanCss", () => {
  it.each<[string, string[]]>([
    ['a{background:url("a.png")}', ["a.png"]],
    ["a{background:url('a.png')}", ["a.png"]],
    ["a{background:url(a.png)}", ["a.png"]],
    ["a{background:url(  a.png  )}", ["a.png"]],
    ['a{background:URL( "a.png" )}', ["a.png"]],
    ["a{background:url(data:image/png;base64,AAAA)}", ["data:image/png;base64,AAAA"]],
    ['@import "a.css";', ["a.css"]],
    ["@import 'a.css' screen;", ["a.css"]],
    ['@import url("a.css");', ["a.css"]],
    ['@import"a.css";', ["a.css"]],
    ["a{background:url(a.png),url(b.png)}", ["a.png", "b.png"]],
    ["@font-face{src:url(a.woff2) format('woff2'),url(a.woff)}", ["a.woff2", "a.woff"]],
    ["a{background:url(a.png?v=1#x)}", ["a.png?v=1#x"]],
    ["a{background:url(%E3%81%82.png)}", ["%E3%81%82.png"]],
  ])("%s", (css, expected) => {
    expect(values(css)).toEqual(expected);
  });

  it.each<[string, string[]]>([
    ["/* url(a.png) */ a{color:red}", []],
    ['a{content:"url(a.png)"}', []],
    ['a[href="url(a.png)"]{color:red}', []],
    ["a{background-image:foo-url(a.png)}", []],
    ["a{background:url()}", []],
    ["a{background:url(a b.png)}", []],
    ['a{background:url("a.png}', []],
    ["a{background:url(a.png}", []],
    ["/* unterminated url(a.png)", []],
    ["", []],
  ])("ignores: %s", (css, expected) => {
    expect(values(css)).toEqual(expected);
  });

  it("returns positions that point at the value", () => {
    const css = 'a{background:url("a.png")}\n@import "b.css";\nb{background:url(c.png)}';
    const refs = scanCss(css);
    expect(refs.map((r) => css.slice(r.start, r.end))).toEqual(["a.png", "b.css", "c.png"]);
    expect(refs.map((r) => r.attr)).toEqual(["url", "@import", "url"]);
  });

  it("tags refs with the given source", () => {
    expect(scanCss("a{background:url(a.png)}").map((r) => r.source)).toEqual(["css"]);
    expect(scanCss("background:url(a.png)", "inline").map((r) => r.source)).toEqual(["inline"]);
  });
});
