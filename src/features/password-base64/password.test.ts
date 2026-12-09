import { describe, expect, it } from "vitest";
import {
  DEFAULT_OPTIONS,
  activeSets,
  clampLength,
  cryptoRandomInt,
  entropyBits,
  generatePassword,
  randomIntFrom,
  strengthOf,
  type PasswordOptions,
} from "./password";

function seeded(seed: number) {
  let a = seed >>> 0;
  return (max: number): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    return Math.floor(r * max);
  };
}

const opts = (patch: Partial<PasswordOptions>): PasswordOptions => ({ ...DEFAULT_OPTIONS, ...patch });

describe("generatePassword", () => {
  it("指定した長さで作る。範囲外の長さは丸める", () => {
    expect(generatePassword(opts({ length: 16 }))).toHaveLength(16);
    expect(generatePassword(opts({ length: 500 }))).toHaveLength(128);
    expect(generatePassword(opts({ length: 1 }))).toHaveLength(4);
    expect(clampLength(Number.NaN)).toBe(16);
  });

  it("選んだ種類の文字を、必ず1つ以上含む", () => {
    const rnd = seeded(1);
    for (let i = 0; i < 300; i++) {
      const pw = generatePassword(opts({ length: 4 }), rnd);
      expect(pw).toMatch(/[a-z]/);
      expect(pw).toMatch(/[A-Z]/);
      expect(pw).toMatch(/[0-9]/);
      expect(pw).toMatch(/[^a-zA-Z0-9]/);
    }
  });

  it("選んでいない種類の文字は使わない", () => {
    const rnd = seeded(2);
    for (let i = 0; i < 100; i++) {
      const pw = generatePassword(opts({ upper: false, digits: false, symbols: false }), rnd);
      expect(pw).toMatch(/^[a-z]+$/);
    }
  });

  it("紛らわしい文字を使わない設定が効く", () => {
    const rnd = seeded(3);
    for (let i = 0; i < 300; i++) {
      expect(generatePassword(opts({ noLookalike: true }), rnd)).not.toMatch(/[0O1lIo]/);
    }
    expect(activeSets(opts({ noLookalike: true, upper: false, symbols: false, lower: false }))).toEqual([
      "23456789",
    ]);
  });

  it("文字の種類が1つも無ければ空文字を返す", () => {
    expect(
      generatePassword(opts({ lower: false, upper: false, digits: false, symbols: false })),
    ).toBe("");
  });

  it("実行のたびに違うパスワードになる", () => {
    expect(generatePassword(DEFAULT_OPTIONS)).not.toBe(generatePassword(DEFAULT_OPTIONS));
  });
});

describe("乱数", () => {
  it("端数の範囲に当たった値は捨てて引き直す", () => {
    const words = [4294967295, 7];
    expect(randomIntFrom(3, () => words.shift() ?? 0)).toBe(1);
  });

  it("範囲外の max は拒否する", () => {
    expect(() => randomIntFrom(0, () => 0)).toThrow(RangeError);
    expect(() => randomIntFrom(1.5, () => 0)).toThrow(RangeError);
  });

  it("cryptoRandomInt は 0 以上 max 未満を返す", () => {
    for (let i = 0; i < 1000; i++) {
      const n = cryptoRandomInt(6);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(6);
    }
  });
});

describe("強さ", () => {
  it("ビット数を計算する", () => {
    expect(entropyBits(opts({ length: 10, upper: false, digits: false, symbols: false }))).toBe(47);
    expect(entropyBits(opts({ lower: false, upper: false, digits: false, symbols: false }))).toBe(0);
  });

  it("段階を分ける", () => {
    expect(strengthOf(39)).toBe("weak");
    expect(strengthOf(40)).toBe("fair");
    expect(strengthOf(60)).toBe("strong");
    expect(strengthOf(80)).toBe("veryStrong");
  });
});
