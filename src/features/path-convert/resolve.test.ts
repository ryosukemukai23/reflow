import { describe, expect, it } from "vitest";
import { resolveTarget } from "./resolve";

type Row = ["relative" | "rootRelative" | "ownAbsolute", string, string, string, string | null];

describe("resolveTarget", () => {
  it.each<Row>([
    ["relative", "a.png", "index.html", "/", "a.png"],
    ["relative", "../a.png", "blog/index.html", "/", "a.png"],
    ["relative", "./sub/", "blog/index.html", "/", "blog/sub/"],
    ["relative", "../", "blog/index.html", "/", ""],
    ["relative", "../../a.png", "blog/index.html", "/", null],
    ["relative", "", "index.html", "/", null],
    ["relative", "%E3%81%82.png", "index.html", "/", "あ.png"],
    ["relative", "%2e%2e/a.png", "blog/index.html", "/", null],
    ["relative", "a%2Fb.png", "index.html", "/", null],
    ["relative", "%E0%A4%A", "index.html", "/", null],
    ["relative", "a//b.png", "index.html", "/", "a/b.png"],
    ["rootRelative", "/assets/a.png", "index.html", "/", "assets/a.png"],
    ["rootRelative", "/", "blog/index.html", "/", ""],
    ["rootRelative", "/blog/a.png", "index.html", "/blog/", "a.png"],
    ["rootRelative", "/blog", "index.html", "/blog/", ""],
    ["rootRelative", "/blog/", "index.html", "/blog/", ""],
    ["rootRelative", "/other/a.png", "index.html", "/blog/", null],
    ["rootRelative", "/blogger/a.png", "index.html", "/blog/", null],
    ["rootRelative", "/a/../b.png", "index.html", "/", "b.png"],
    ["ownAbsolute", "https://example.com/assets/a.png", "index.html", "/", "assets/a.png"],
    ["ownAbsolute", "//example.com/a/", "index.html", "/", "a/"],
    ["ownAbsolute", "https://example.com", "index.html", "/", ""],
    ["ownAbsolute", "https://example.com/blog/a.png", "index.html", "/blog/", "a.png"],
    ["ownAbsolute", "https://example.com/%E3%81%82.png", "index.html", "/", "あ.png"],
    ["ownAbsolute", "https://example.com/blog/a.png", "index.html", "/", "blog/a.png"],
  ])("%s %s from %s base %s -> %s", (refClass, path, fromFile, basePath, expected) => {
    expect(resolveTarget({ refClass, path, fromFile, basePath })).toBe(expected);
  });
});
