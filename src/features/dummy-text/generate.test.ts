import { describe, expect, it } from "vitest";
import { clampAmount, generateDummy, type DummyOptions } from "./generate";

function seeded(seed: number) {
  let a = seed >>> 0;
  return (max: number): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * max);
  };
}

const o = (p: Partial<DummyOptions>): DummyOptions => ({
  lang: "ja",
  unit: "paragraphs",
  amount: 3,
  ...p,
});

describe("generateDummy", () => {
  it("段落数を指定すると、その数の段落を空行で区切って作る", () => {
    const r = generateDummy(o({ amount: 4 }), seeded(1));
    expect(r.paragraphs).toBe(4);
    expect(r.text.split("\n\n")).toHaveLength(4);
  });

  it("文数を指定すると、その数の文を1段落に作る", () => {
    for (const lang of ["ja", "en"] as const) {
      const r = generateDummy(o({ lang, unit: "sentences", amount: 7 }), seeded(2));
      expect(r.sentences).toBe(7);
      expect(r.paragraphs).toBe(1);
    }
  });

  it("文字数を指定すると、その文字数ちょうどで作る", () => {
    for (const lang of ["ja", "en"] as const) {
      for (const amount of [10, 55, 300, 1234]) {
        const r = generateDummy(o({ lang, unit: "chars", amount }), seeded(amount));
        expect(r.chars).toBe(amount);
        expect(r.text).toHaveLength(amount);
      }
    }
  });

  it("文字数で切ったときは、句点で終わる", () => {
    expect(generateDummy(o({ unit: "chars", amount: 25 }), seeded(3)).text).toMatch(/。$/);
    expect(generateDummy(o({ lang: "en", unit: "chars", amount: 25 }), seeded(3)).text).toMatch(/\.$/);
  });

  it("同じ文を続けて並べない", () => {
    const r = generateDummy(o({ unit: "sentences", amount: 200 }), () => 0);
    const parts = r.text.split("。").filter(Boolean);
    for (let i = 1; i < parts.length; i++) expect(parts[i]).not.toBe(parts[i - 1]);
  });

  it("英語は文を空白で、日本語は詰めてつなぐ", () => {
    expect(generateDummy(o({ lang: "en", unit: "sentences", amount: 2 }), seeded(4)).text).toMatch(/\. [A-Z]/);
    expect(generateDummy(o({ unit: "sentences", amount: 2 }), seeded(4)).text).not.toMatch(/ /);
  });

  it("範囲外の量は丸める", () => {
    expect(clampAmount("paragraphs", 999)).toBe(50);
    expect(clampAmount("paragraphs", 0)).toBe(1);
    expect(clampAmount("chars", Number.NaN)).toBe(10);
    expect(generateDummy(o({ amount: 999 })).paragraphs).toBe(50);
  });

  it("実行のたびに違う結果になる", () => {
    const a = generateDummy(o({ unit: "sentences", amount: 30 }));
    const b = generateDummy(o({ unit: "sentences", amount: 30 }));
    expect(a.text).not.toBe(b.text);
  });
});
