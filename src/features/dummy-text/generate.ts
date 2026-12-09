import { cryptoRandomInt, type RandomInt } from "../password-base64/password";

export type DummyLang = "ja" | "en";
export type DummyUnit = "paragraphs" | "sentences" | "chars";

export interface DummyOptions {
  lang: DummyLang;
  unit: DummyUnit;
  amount: number;
}

export interface DummyResult {
  text: string;
  paragraphs: number;
  sentences: number;
  chars: number;
}

export const DEFAULT_DUMMY: DummyOptions = { lang: "ja", unit: "paragraphs", amount: 3 };

export const LIMITS: Record<DummyUnit, { min: number; max: number }> = {
  paragraphs: { min: 1, max: 50 },
  sentences: { min: 1, max: 200 },
  chars: { min: 10, max: 10000 },
};

const JA: readonly string[] = [
  "ここにダミーの文章が入ります。",
  "実際の文章が決まるまでの仮の文です。",
  "文字の量や行の長さを確かめるために使います。",
  "デザインの見た目を整えるための例文です。",
  "この文は内容に意味がありません。",
  "ページの余白や行間を確認してください。",
  "本番では正しい文章に差し替えます。",
  "段落ごとの長さの違いも見ておきましょう。",
  "見出しと本文のバランスを確かめられます。",
  "スマートフォンでの折り返しも確認できます。",
  "公開する前に、必ず本文を入れ替えてください。",
  "文章が長くなったときの表示を試すための文です。",
];

const EN: readonly string[] = [
  "This is placeholder text for your layout.",
  "It stands in until the real copy is ready.",
  "Use it to check line length and spacing.",
  "The sentences carry no meaning on purpose.",
  "Check how the page looks with a few paragraphs.",
  "Replace this text before the page goes live.",
  "Compare how headings and body text balance.",
  "Wrapping on a small screen is easy to test.",
  "A longer paragraph shows how the layout copes.",
  "Nothing here is meant to be read closely.",
  "Swap in the final wording when it is decided.",
  "Short and long sentences help test the design.",
];

const SENTENCES_PER_PARAGRAPH = { min: 3, max: 6 };

export function clampAmount(unit: DummyUnit, n: number): number {
  const { min, max } = LIMITS[unit];
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

function pick(list: readonly string[], rnd: RandomInt, prev: string): string {
  let s = list[rnd(list.length)] ?? "";
  if (s === prev) s = list[(list.indexOf(s) + 1) % list.length] ?? s;
  return s;
}

function join(lang: DummyLang, parts: string[]): string {
  return parts.join(lang === "ja" ? "" : " ");
}

// 指定の文字数ちょうどに切り、最後を句点で閉じる
function cutTo(lang: DummyLang, text: string, chars: number): string {
  if (text.length <= chars) return text;
  const stop = lang === "ja" ? "。" : ".";
  return text.slice(0, chars - 1) + stop;
}

export function generateDummy(o: DummyOptions, rnd: RandomInt = cryptoRandomInt): DummyResult {
  const list = o.lang === "ja" ? JA : EN;
  const amount = clampAmount(o.unit, o.amount);
  let prev = "";
  const next = (): string => {
    prev = pick(list, rnd, prev);
    return prev;
  };

  const paragraphs: string[][] = [];
  if (o.unit === "paragraphs") {
    const { min, max } = SENTENCES_PER_PARAGRAPH;
    for (let p = 0; p < amount; p++) {
      const count = min + rnd(max - min + 1);
      paragraphs.push(Array.from({ length: count }, next));
    }
  } else if (o.unit === "sentences") {
    paragraphs.push(Array.from({ length: amount }, next));
  } else {
    const parts: string[] = [];
    while (join(o.lang, parts).length < amount) parts.push(next());
    paragraphs.push(parts);
  }

  let text = paragraphs.map((p) => join(o.lang, p)).join("\n\n");
  if (o.unit === "chars") text = cutTo(o.lang, text, amount);

  return {
    text,
    paragraphs: text === "" ? 0 : text.split("\n\n").length,
    sentences: paragraphs.reduce((sum, p) => sum + p.length, 0),
    chars: text.length,
  };
}
