import { describe, expect, it } from "vitest";
import { applyIndexMode } from "./index-mode";

describe("applyIndexMode directory", () => {
  it.each([
    ["index.html", ""],
    ["about/index.html", "about/"],
    ["about/index.htm", "about/"],
    ["a/INDEX.HTML", "a/"],
    ["about/", "about/"],
    ["", ""],
    ["my-index.html", "my-index.html"],
    ["a/b.html", "a/b.html"],
    ["assets/a.png", "assets/a.png"],
  ])("%s -> %s", (target, expected) => {
    expect(applyIndexMode(target, "directory")).toBe(expected);
  });
});

describe("applyIndexMode file", () => {
  it.each([
    ["", "index.html"],
    ["about/", "about/index.html"],
    ["about/index.html", "about/index.html"],
    ["about/x.html", "about/x.html"],
    ["assets/a.png", "assets/a.png"],
  ])("%s -> %s", (target, expected) => {
    expect(applyIndexMode(target, "file")).toBe(expected);
  });
});
