import { describe, expect, it } from "vitest";
import { splitSuffix } from "./keep-suffix";

describe("splitSuffix", () => {
  it.each([
    ["a.png", "a.png", ""],
    ["a.png?v=1", "a.png", "?v=1"],
    ["a.png#top", "a.png", "#top"],
    ["a.png?v=1#top", "a.png", "?v=1#top"],
    ["a.png#top?x=1", "a.png", "#top?x=1"],
    ["/about/?a=1", "/about/", "?a=1"],
    ["?a=1", "", "?a=1"],
    ["#x", "", "#x"],
    ["", "", ""],
    ["https://example.com/a?b=c#d", "https://example.com/a", "?b=c#d"],
  ])("%s -> %s + %s", (value, path, suffix) => {
    expect(splitSuffix(value)).toEqual({ path, suffix });
  });
});
