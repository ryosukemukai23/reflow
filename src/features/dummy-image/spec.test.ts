import { describe, expect, it } from "vitest";
import {
  DEFAULT_SPEC,
  clampSize,
  fileName,
  imgTag,
  labelOf,
  normalizeColor,
  parseSizes,
  readableText,
} from "./spec";

describe("dummy-image spec", () => {
  it("サイズを 1〜4000 に丸める", () => {
    expect(clampSize(0)).toBe(1);
    expect(clampSize(99999)).toBe(4000);
    expect(clampSize(600.9)).toBe(600);
    expect(clampSize(Number.NaN)).toBe(1);
  });

  it("色を #rrggbb にそろえる", () => {
    expect(normalizeColor("#FFF")).toBe("#ffffff");
    expect(normalizeColor("c0ffee")).toBe("#c0ffee");
    expect(normalizeColor(" #123 ")).toBe("#112233");
    expect(normalizeColor("red")).toBeNull();
    expect(normalizeColor("#12345")).toBeNull();
  });

  it("背景が明るければ黒、暗ければ白の文字にする", () => {
    expect(readableText("#ffffff")).toBe("#000000");
    expect(readableText("#cccccc")).toBe("#000000");
    expect(readableText("#000000")).toBe("#ffffff");
    expect(readableText("#1e3a8a")).toBe("#ffffff");
    expect(readableText("zzz")).toBe("#000000");
  });

  it("文字が空なら「幅×高さ」を表示する", () => {
    expect(labelOf({ width: 600, height: 400, label: "" })).toBe("600×400");
    expect(labelOf({ width: 600, height: 400, label: "  " })).toBe("600×400");
    expect(labelOf({ width: 600, height: 400, label: "Hero" })).toBe("Hero");
  });

  it("ファイル名と img タグを作る", () => {
    expect(fileName({ width: 600, height: 400, format: "png" })).toBe("dummy-600x400.png");
    expect(imgTag(DEFAULT_SPEC, "images")).toBe(
      '<img src="images/dummy-600x400.png" width="600" height="400" alt="">',
    );
    expect(imgTag(DEFAULT_SPEC, "images/")).toContain('src="images/dummy-600x400.png"');
    expect(imgTag({ ...DEFAULT_SPEC, format: "jpg" }, "")).toContain('src="dummy-600x400.jpg"');
  });

  it("サイズの一覧を読み、同じサイズは1つにまとめる", () => {
    expect(parseSizes("600x400, 300×200 600x400").sizes).toEqual([
      { width: 600, height: 400 },
      { width: 300, height: 200 },
    ]);
  });

  it("読めないものと範囲外は invalid に分ける", () => {
    const r = parseSizes("600x400 abc 0x10 5000x10 12x");
    expect(r.sizes).toEqual([{ width: 600, height: 400 }]);
    expect(r.invalid).toEqual(["abc", "0x10", "5000x10", "12x"]);
  });
});
