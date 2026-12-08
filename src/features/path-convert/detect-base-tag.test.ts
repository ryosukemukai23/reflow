import { describe, expect, it } from "vitest";
import { hasBaseHref } from "./detect-base-tag";
import { scanHtml } from "./scan-html";

describe("hasBaseHref", () => {
  it.each<[string, boolean]>([
    ['<base href="/x/">', true],
    ["<BASE HREF=/x/>", true],
    ['<base target="_blank">', false],
    ['<a href="a">', false],
    ['<!-- <base href="/x/"> -->', false],
    ['<script>var a="<base href=/x/>";</script>', false],
    ["", false],
  ])("%s", (html, expected) => {
    expect(hasBaseHref(scanHtml(html))).toBe(expected);
  });
});
