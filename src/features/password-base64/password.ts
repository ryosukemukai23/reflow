export interface PasswordOptions {
  length: number;
  lower: boolean;
  upper: boolean;
  digits: boolean;
  symbols: boolean;
  noLookalike: boolean;
}

export type Strength = "weak" | "fair" | "strong" | "veryStrong";
export type RandomInt = (max: number) => number;

export const MIN_LENGTH = 4;
export const MAX_LENGTH = 128;

export const DEFAULT_OPTIONS: PasswordOptions = {
  length: 16,
  lower: true,
  upper: true,
  digits: true,
  symbols: true,
  noLookalike: false,
};

const SETS = {
  lower: "abcdefghijklmnopqrstuvwxyz",
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  digits: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.?",
} as const;

const LOOKALIKE = "0O1lIo";

// 0 以上 max 未満の整数を、偏りなく選ぶ。範囲の端数にあたる値は捨てて引き直す
export function randomIntFrom(max: number, nextWord: () => number): number {
  if (!Number.isInteger(max) || max < 1 || max > 0x100000000) {
    throw new RangeError("max must be an integer from 1 to 2^32");
  }
  const limit = Math.floor(0x100000000 / max) * max;
  for (;;) {
    const x = nextWord();
    if (x < limit) return x % max;
  }
}

export function cryptoRandomInt(max: number): number {
  const buf = new Uint32Array(1);
  return randomIntFrom(max, () => {
    crypto.getRandomValues(buf);
    return buf[0] ?? 0;
  });
}

export function activeSets(o: PasswordOptions): string[] {
  const out: string[] = [];
  for (const key of ["lower", "upper", "digits", "symbols"] as const) {
    if (!o[key]) continue;
    const chars = [...SETS[key]].filter((c) => !(o.noLookalike && LOOKALIKE.includes(c))).join("");
    if (chars) out.push(chars);
  }
  return out;
}

export function clampLength(n: number): number {
  if (!Number.isFinite(n)) return DEFAULT_OPTIONS.length;
  return Math.min(MAX_LENGTH, Math.max(MIN_LENGTH, Math.trunc(n)));
}

export function generatePassword(o: PasswordOptions, rnd: RandomInt = cryptoRandomInt): string {
  const sets = activeSets(o);
  if (sets.length === 0) return "";
  const length = Math.max(clampLength(o.length), sets.length);
  const all = sets.join("");

  // 選んだ種類を1文字ずつ必ず入れ、残りは全体から選んで、最後に混ぜる
  const chars: string[] = sets.map((s) => s.charAt(rnd(s.length)));
  while (chars.length < length) chars.push(all.charAt(rnd(all.length)));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    const a = chars[i] ?? "";
    const b = chars[j] ?? "";
    chars[i] = b;
    chars[j] = a;
  }
  return chars.join("");
}

export function entropyBits(o: PasswordOptions): number {
  const sets = activeSets(o);
  if (sets.length === 0) return 0;
  const length = Math.max(clampLength(o.length), sets.length);
  return Math.round(length * Math.log2(sets.join("").length));
}

export function strengthOf(bits: number): Strength {
  if (bits < 40) return "weak";
  if (bits < 60) return "fair";
  if (bits < 80) return "strong";
  return "veryStrong";
}
