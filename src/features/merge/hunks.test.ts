import { describe, expect, it } from "vitest";
import { diffLines } from "./diff";
import { applyDecisions, countHunks, toSegments } from "./hunks";

const seg = (before: string, after: string) => toSegments(diffLines(before, after));

describe("toSegments", () => {
  it("変更なしなら hunk は 0 件", () => expect(countHunks(seg("a\nb", "a\nb"))).toBe(0));
  it("離れた変更は別々の hunk になる", () => {
    const s = seg("a\nb\nc", "a\nX\nc\nY");
    expect(countHunks(s)).toBe(2);
    expect(s.filter((x) => x.kind === "hunk")).toEqual([
      { kind: "hunk", index: 0, adds: ["X"], dels: ["b"] },
      { kind: "hunk", index: 1, adds: ["Y"], dels: [] },
    ]);
  });
});

describe("applyDecisions", () => {
  const cases: [string, string][] = [
    ["a\nb\nc", "a\nX\nc\nY"],
    ["", "a\nb"],
    ["a\nb", ""],
    ["a\nb\nc", "a\nb\nc"],
    ["x\n", "x\ny\n"],
  ];

  it.each(cases)("全採用なら after、全却下なら before に戻る（%j → %j）", (before, after) => {
    const s = seg(before, after);
    const n = countHunks(s);
    expect(applyDecisions(s, Array(n).fill(true))).toBe(after);
    expect(applyDecisions(s, Array(n).fill(false))).toBe(before);
  });

  it("1つだけ却下できる", () => {
    const s = seg("a\nb\nc", "a\nX\nc\nY");
    expect(applyDecisions(s, [false, true])).toBe("a\nb\nc\nY");
    expect(applyDecisions(s, [true, false])).toBe("a\nX\nc");
  });

  it("指定が足りない hunk は採用扱い", () => {
    const s = seg("a\nb\nc", "a\nX\nc\nY");
    expect(applyDecisions(s, [])).toBe("a\nX\nc\nY");
  });
});
