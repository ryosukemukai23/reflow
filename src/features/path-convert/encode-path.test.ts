import { describe, expect, it } from "vitest";
import { detectStyle, encodePath } from "./encode-path";

describe("detectStyle", () => {
  it.each<[string, string]>([
    ["a.png", "raw"],
    ["あ.png", "raw"],
    ["a%20b.png", "percent"],
    ["%E3%81%82.png", "percent"],
    ["%e3%81%82.png", "percent"],
    ["100%", "raw"],
  ])("%s -> %s", (path, expected) => {
    expect(detectStyle(path)).toBe(expected);
  });
});

describe("encodePath", () => {
  it.each<[string, "raw" | "percent", string]>([
    ["a/b.png", "raw", "a/b.png"],
    ["あ.png", "raw", "あ.png"],
    ["あ.png", "percent", "%E3%81%82.png"],
    ["a b.png", "raw", "a%20b.png"],
    ["a#b?c.png", "raw", "a%23b%3Fc.png"],
    ["100%.png", "raw", "100%25.png"],
    ["a'b\"c.png", "raw", "a%27b%22c.png"],
    ["a<b>c.png", "raw", "a%3Cb%3Ec.png"],
    ["a\\b.png", "raw", "a%5Cb.png"],
    ["a\u3000b.png", "raw", "a%E3%80%80b.png"],
    ["😀.png", "percent", "%F0%9F%98%80.png"],
    ["😀.png", "raw", "😀.png"],
    ["../a(1).png", "raw", "../a(1).png"],
    ["https://example.com/a.png", "percent", "https://example.com/a.png"],
  ])("%s (%s) -> %s", (path, style, expected) => {
    expect(encodePath(path, style)).toBe(expected);
  });
});
