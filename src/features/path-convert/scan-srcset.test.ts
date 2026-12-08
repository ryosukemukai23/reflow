import { describe, expect, it } from "vitest";
import { scanSrcset } from "./scan-srcset";

const values = (s: string) => scanSrcset(s).map((u) => u.value);

describe("scanSrcset", () => {
  it.each<[string, string[]]>([
    ["a.png", ["a.png"]],
    ["a.png 1x, b.png 2x", ["a.png", "b.png"]],
    ["a.png 480w,b.png 800w", ["a.png", "b.png"]],
    ["a.png, b.png", ["a.png", "b.png"]],
    ["a.png,b.png", ["a.png,b.png"]],
    ["  a.png  1x  ,  b.png  ", ["a.png", "b.png"]],
    ["a.png 1x,\n  b.png 2x", ["a.png", "b.png"]],
    ["data:image/png;base64,AAAA 1x, b.png", ["data:image/png;base64,AAAA", "b.png"]],
    ["a.png?v=1,2 1x", ["a.png?v=1,2"]],
    ["", []],
    [",,,", []],
    ["   ", []],
  ])("%j", (srcset, expected) => {
    expect(values(srcset)).toEqual(expected);
  });

  it("returns positions shifted by the base offset", () => {
    const srcset = "a.png 1x, b.png";
    const full = "xxxxx" + srcset;
    const urls = scanSrcset(srcset, 5);
    expect(urls.map((u) => full.slice(u.start, u.end))).toEqual(["a.png", "b.png"]);
  });
});
