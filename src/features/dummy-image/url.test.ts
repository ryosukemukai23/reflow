import { describe, expect, it } from "vitest";
import { MAX_TEXT, buildPhPath, buildSvg, cleanText, parsePh, type PhSpec } from "./url";

const ok = (segments: string[], text: string | null = null): PhSpec => {
  const r = parsePh(segments, text);
  if (!r.ok) throw new Error("expected ok, got " + r.error);
  return r.spec;
};
const err = (segments: string[]) => {
  const r = parsePh(segments, null);
  return r.ok ? "ok" : r.error;
};

describe("parsePh", () => {
  it("サイズだけ。色は背景に合わせる", () => {
    expect(ok(["600x400.svg"])).toEqual({
      width: 600,
      height: 400,
      bg: "#cccccc",
      fg: "#000000",
      fontSize: null,
      text: "",
    });
  });

  it("色が1つなら文字色、2つなら背景色と文字色", () => {
    expect(ok(["ff0000", "10x10.svg"]).fg).toBe("#ff0000");
    expect(ok(["ff0000", "10x10.svg"]).bg).toBe("#cccccc");
    const two = ok(["3d4070", "fff", "150x150.svg"]);
    expect([two.bg, two.fg]).toEqual(["#3d4070", "#ffffff"]);
  });

  it("3つなら、文字サイズ・背景色・文字色", () => {
    const s = ok(["24", "cc9999", "993333", "150x100.svg"]);
    expect([s.fontSize, s.bg, s.fg]).toEqual([24, "#cc9999", "#993333"]);
  });

  it("text を読み、長さを制限し、改行を空白にする", () => {
    expect(ok(["10x10.svg"], "Hero").text).toBe("Hero");
    expect(cleanText("a\nb")).toBe("a b");
    expect([...cleanText("あ".repeat(100))]).toHaveLength(MAX_TEXT);
  });

  it("不正な入力は、種類ごとのエラーにする", () => {
    expect(err(["abc"])).toBe("path");
    expect(err(["600x400.png"])).toBe("format");
    expect(err(["0x10.svg"])).toBe("size");
    expect(err(["5000x10.svg"])).toBe("size");
    expect(err(["zzz", "10x10.svg"])).toBe("color");
    expect(err(["2", "ccc", "000", "10x10.svg"])).toBe("fontSize");
    expect(err(["x", "ccc", "000", "10x10.svg"])).toBe("fontSize");
    expect(err(["1", "2", "3", "4", "10x10.svg"])).toBe("path");
  });
});

describe("buildPhPath", () => {
  it("解析と組み立てが往復できる", () => {
    const spec = ok(["24", "cc9999", "993333", "150x100.svg"], "Hi あ&b");
    expect(buildPhPath(spec)).toBe("/api/ph/24/cc9999/993333/150x100.svg?text=Hi%20%E3%81%82%26b");
    expect(buildPhPath(ok(["600x400.svg"]))).toBe("/api/ph/cccccc/000000/600x400.svg");
  });
});

describe("buildSvg", () => {
  it("寸法と色を入れ、文字が空なら「幅×高さ」を出す", () => {
    const svg = buildSvg(ok(["600x400.svg"]));
    expect(svg).toContain('width="600" height="400"');
    expect(svg).toContain('fill="#cccccc"');
    expect(svg).toContain(">600×400</text>");
  });

  it("文字は必ずエスケープする", () => {
    const svg = buildSvg(ok(["100x50.svg"], '<script>alert("x")</script>&'));
    expect(svg).not.toContain("<script>");
    expect(svg).toContain("&lt;script&gt;");
    expect(svg).toContain("&amp;");
  });

  it("文字サイズを指定したら、そのまま使う", () => {
    expect(buildSvg(ok(["30", "ccc", "000", "200x100.svg"]))).toContain('font-size="30.00"');
  });

  it("幅いっぱいにならないよう、長い文字は小さくする", () => {
    const small = buildSvg(ok(["100x100.svg"], "x".repeat(40)));
    const size = Number(/font-size="([\d.]+)"/.exec(small)?.[1]);
    expect(size).toBeLessThan(10);
  });
});
