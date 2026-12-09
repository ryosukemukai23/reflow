import { describe, expect, it } from "vitest";
import { handlePh } from "./handler";

describe("handlePh", () => {
  it("正しい URL なら SVG を返し、キャッシュを付ける", () => {
    const r = handlePh("/api/ph/3d4070/ffffff/150x100.svg?text=Hero");
    expect(r.status).toBe(200);
    expect(r.type).toBe("image/svg+xml; charset=utf-8");
    expect(r.cache).toContain("s-maxage");
    expect(r.body).toContain('width="150" height="100"');
    expect(r.body).toContain(">Hero</text>");
  });

  it("日本語の文字（パーセントエンコード）を読む", () => {
    const r = handlePh("/api/ph/200x100.svg?text=%E3%83%86%E3%82%B9%E3%83%88");
    expect(r.status).toBe(200);
    expect(r.body).toContain(">テスト</text>");
  });

  it("文字に入れたタグは、そのまま出さない", () => {
    const r = handlePh("/api/ph/200x100.svg?text=%3Cscript%3Ealert(1)%3C%2Fscript%3E");
    expect(r.status).toBe(200);
    expect(r.body).not.toContain("<script>");
  });

  it("範囲外・不正な指定は 400 にする", () => {
    expect(handlePh("/api/ph/5000x100.svg").status).toBe(400);
    expect(handlePh("/api/ph/600x400.png").status).toBe(400);
    expect(handlePh("/api/ph/zzz/600x400.svg").status).toBe(400);
    expect(handlePh("/api/ph/").status).toBe(400);
    expect(handlePh("/other/600x400.svg").status).toBe(400);
  });

  it("壊れたパーセントエンコードでも落ちない", () => {
    expect(handlePh("/api/ph/%E0%A4%A/600x400.svg").status).toBe(400);
  });
});
