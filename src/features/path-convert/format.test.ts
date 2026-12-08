import { describe, expect, it } from "vitest";
import { formatPath, normalizeBasePath } from "./format";

const base = { origin: "https://example.com", basePath: "/" };

describe("normalizeBasePath", () => {
  it.each([
    ["", "/"],
    ["/", "/"],
    ["blog", "/blog/"],
    ["/blog", "/blog/"],
    ["/blog/", "/blog/"],
    ["//a//b/", "/a/b/"],
  ])("%s -> %s", (input, expected) => {
    expect(normalizeBasePath(input)).toBe(expected);
  });
});

describe("formatPath relative", () => {
  it.each([
    ["assets/a.png", "index.html", "assets/a.png"],
    ["assets/a.png", "blog/post/index.html", "../../assets/a.png"],
    ["blog/a.png", "blog/index.html", "a.png"],
    ["blog/", "blog/index.html", "./"],
    ["", "blog/index.html", "../"],
    ["", "index.html", "./"],
    ["about/", "index.html", "about/"],
    ["blog/sub/", "blog/index.html", "sub/"],
    ["blog/", "blog/post/index.html", "../"],
    ["assets/a.png", "about/index.html", "../assets/a.png"],
  ])("%s from %s -> %s", (target, from, expected) => {
    expect(formatPath(target, from, { ...base, format: "relative" })).toBe(expected);
  });
});

describe("formatPath rootRelative", () => {
  it.each([
    ["assets/a.png", "/", "/assets/a.png"],
    ["", "/", "/"],
    ["about/", "/", "/about/"],
    ["assets/a.png", "/blog/", "/blog/assets/a.png"],
    ["", "/blog", "/blog/"],
  ])("%s with base %s -> %s", (target, basePath, expected) => {
    expect(formatPath(target, "index.html", { ...base, basePath, format: "rootRelative" })).toBe(expected);
  });
});

describe("formatPath absolute", () => {
  it.each([
    ["assets/a.png", "https://example.com", "/", "https://example.com/assets/a.png"],
    ["assets/a.png", "https://example.com/", "/", "https://example.com/assets/a.png"],
    ["about/", "https://example.com", "/blog/", "https://example.com/blog/about/"],
    ["", "https://example.com", "/", "https://example.com/"],
  ])("%s with origin %s base %s -> %s", (target, origin, basePath, expected) => {
    expect(formatPath(target, "index.html", { format: "absolute", origin, basePath })).toBe(expected);
  });
});
