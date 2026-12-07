import { describe, expect, it } from "vitest";
import { isSupported, outputPath, scaleSize } from "./resize";

describe("resize", () => {
  it("拡大はせず、アスペクト比を保って縮小する", () => {
    expect(scaleSize(4000, 2000, 1920, 1920)).toEqual({ width: 1920, height: 960, resized: true });
    expect(scaleSize(800, 600, 1920, 1920)).toEqual({ width: 800, height: 600, resized: false });
  });
  it("出力パスの拡張子を変換する", () => {
    expect(outputPath("a/b.png", "webp", false)).toBe("a/b.webp");
    expect(outputPath("a/b.png", "jpeg", false)).toBe("a/b.jpg");
    expect(outputPath("a/b.png", "original", false)).toBe("a/b.png");
    expect(outputPath("a/b.svg", "webp", true)).toBe("a/b.svg");
  });
  it("対応形式の判定", () => {
    expect(isSupported("x.JPG")).toBe(true);
    expect(isSupported("x.svg")).toBe(true);
    expect(isSupported("x.txt")).toBe(false);
  });
});
