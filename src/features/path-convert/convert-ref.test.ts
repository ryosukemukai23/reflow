import { describe, expect, it } from "vitest";
import { convertRef } from "./convert-ref";
import type { ConvertOptions } from "./types";

const base: ConvertOptions = {
  format: "relative",
  origin: "https://example.com",
  ownHosts: ["example.com", "www.example.com"],
  basePath: "/",
  indexMode: "directory",
  convertInlineStyle: true,
};

type Row = [string, string, Partial<ConvertOptions>, string | null];

describe("convertRef", () => {
  it.each<Row>([
    ["https://example.com/assets/a.png", "blog/index.html", {}, "../assets/a.png"],
    ["/assets/a.png", "blog/post/index.html", {}, "../../assets/a.png"],
    ["../assets/a.png", "blog/index.html", { format: "rootRelative" }, "/assets/a.png"],
    ["../assets/a.png", "blog/index.html", { format: "absolute" }, "https://example.com/assets/a.png"],
    ["//www.example.com/a.png", "index.html", { format: "rootRelative" }, "/a.png"],
    ["/a.png?v=1#x", "index.html", {}, "a.png?v=1#x"],
    ["/a.png", "index.html", { format: "absolute", origin: "https://example.com/" }, "https://example.com/a.png"],
    ["  /a.png  ", "index.html", {}, "  a.png  "],
    ["/a$&b.png", "index.html", {}, "a$&b.png"],
    ["./a.png", "index.html", {}, "a.png"],
  ])("%s from %s", (value, fromFile, over, expected) => {
    expect(convertRef(value, fromFile, { ...base, ...over })).toBe(expected);
  });

  it.each<Row>([
    ["https://cdn.example.org/a.js", "index.html", {}, null],
    ["#top", "index.html", {}, null],
    ["mailto:x@example.com", "index.html", {}, null],
    ["../a.png", "blog/index.html", {}, null],
    ["a.png", "index.html", {}, null],
    ["../../a.png", "index.html", {}, null],
    ["?a=1", "index.html", {}, null],
  ])("unchanged: %s from %s", (value, fromFile, over, expected) => {
    expect(convertRef(value, fromFile, { ...base, ...over })).toBe(expected);
  });

  it.each<Row>([
    ["/about/index.html", "index.html", {}, "about/"],
    ["/about/index.htm", "index.html", {}, "about/"],
    ["/about/", "index.html", { indexMode: "file" }, "about/index.html"],
    ["about/index.html", "index.html", { indexMode: "file" }, null],
    ["https://example.com/", "blog/index.html", { format: "rootRelative", indexMode: "file" }, "/index.html"],
  ])("index: %s from %s", (value, fromFile, over, expected) => {
    expect(convertRef(value, fromFile, { ...base, ...over })).toBe(expected);
  });

  it.each<Row>([
    ["https://example.com/blog/a.png", "index.html", { basePath: "/blog/" }, "a.png"],
    ["a.png", "index.html", { format: "rootRelative", basePath: "/blog/" }, "/blog/a.png"],
    ["/other/a.png", "index.html", { basePath: "/blog/" }, null],
  ])("basePath: %s from %s", (value, fromFile, over, expected) => {
    expect(convertRef(value, fromFile, { ...base, ...over })).toBe(expected);
  });

  it.each<Row>([
    ["a%20b.png", "index.html", {}, null],
    ["%E3%81%82.png", "dir/index.html", { format: "rootRelative" }, "/dir/%E3%81%82.png"],
    ["あ.png", "index.html", {}, null],
    ["/あ.png", "blog/index.html", {}, "../あ.png"],
    ["%e3%81%82.png", "index.html", {}, null],
    ["a%27b.png", "index.html", {}, null],
    ["a%27b.png", "index.html", { format: "rootRelative" }, "/a%27b.png"],
  ])("encoding: %s from %s", (value, fromFile, over, expected) => {
    expect(convertRef(value, fromFile, { ...base, ...over })).toBe(expected);
  });
});


describe("convertRef forceAbsolute", () => {
  it("converts a relative-format canonical URL to absolute", () => {
    expect(
      convertRef(
        "/about/",
        "index.html",
        base,
        { forceAbsolute: true },
      ),
    ).toBe("https://example.com/about/");
  });

  it("converts a rootRelative-format canonical URL to absolute", () => {
    expect(
      convertRef(
        "/about/",
        "index.html",
        { ...base, format: "rootRelative" },
        { forceAbsolute: true },
      ),
    ).toBe("https://example.com/about/");
  });

  it("converts og:image to absolute regardless of output format", () => {
    expect(
      convertRef(
        "/images/og.png",
        "index.html",
        { ...base, format: "relative" },
        { forceAbsolute: true },
      ),
    ).toBe("https://example.com/images/og.png");
  });

  it("does not convert forceAbsolute refs when origin is empty", () => {
    expect(
      convertRef(
        "/about/",
        "index.html",
        { ...base, origin: "" },
        { forceAbsolute: true },
      ),
    ).toBeNull();
  });

  it("keeps normal refs using the selected output format", () => {
    expect(
      convertRef(
        "/about/",
        "index.html",
        base,
      ),
    ).toBe("about/");
  });
});
