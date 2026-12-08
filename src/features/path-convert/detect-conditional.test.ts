import { describe, expect, it } from "vitest";
import { hasConditionalRefs } from "./detect-conditional";

describe("hasConditionalRefs", () => {
  it.each<[string, boolean]>([
    ['<!--[if lt IE 9]><script src="html5.js"></script><![endif]-->', true],
    ['<!--[if IE]><link href="ie.css" rel="stylesheet"><![endif]-->', true],
    ["<!--[if IE]><style>a{background:url(a.png)}</style><![endif]-->", true],
    ["<!--[if IE]><p>text</p><![endif]-->", false],
    ['<!--[if !IE]><!--><a href="a"></a><!--<![endif]-->', false],
    ['<!-- <a href="a"> -->', false],
    ['<a href="a">', false],
    ["", false],
  ])("%s", (html, expected) => {
    expect(hasConditionalRefs(html)).toBe(expected);
  });
});
