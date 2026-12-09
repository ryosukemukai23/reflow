import { describe, expect, it } from "vitest";
import { parsePhUrl, svgDataUrl } from "./url";

describe("parsePhUrl", () => {
  it("絶対 URL から、色・サイズ・文字を読む", () => {
    const r = parsePhUrl("https://example.com/api/ph/3d4070/ffffff/150x100.svg?text=Hello%20World");
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.spec.width).toBe(150);
      expect(r.spec.height).toBe(100);
      expect(r.spec.bg).toBe("#3d4070");
      expect(r.spec.fg).toBe("#ffffff");
      expect(r.spec.text).toBe("Hello World");
    }
  });

  it("パスだけでも、前後の空白があっても読める", () => {
    expect(parsePhUrl("  /api/ph/600x400.svg  ").ok).toBe(true);
  });

  it("読めない URL は、種類つきのエラーにする", () => {
    expect(parsePhUrl("https://placehold.jp/150x150.png")).toEqual({ ok: false, error: "path" });
    expect(parsePhUrl("/api/ph/150x150.png")).toEqual({ ok: false, error: "format" });
    expect(parsePhUrl("/api/ph/zzz/150x150.svg")).toEqual({ ok: false, error: "color" });
  });
});

describe("svgDataUrl", () => {
  it("data: URL にして、タグの記号は残さない", () => {
    const r = parsePhUrl("/api/ph/200x100.svg?text=%3Cb%3E");
    if (!r.ok) throw new Error("expected ok");
    const url = svgDataUrl(r.spec);
    expect(url.startsWith("data:image/svg+xml;charset=utf-8,")).toBe(true);
    expect(url).not.toContain("<");
  });
});
