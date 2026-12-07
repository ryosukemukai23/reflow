import { describe, expect, it } from "vitest";
import { diffLines, diffStats } from "./diff";

describe("diffLines", () => {
  it("同一なら変更なし", () =>
    expect(diffStats(diffLines("a\nb", "a\nb"))).toEqual({ added: 0, removed: 0 }));
  it("行の挿入・削除を検出する", () => {
    const ops = diffLines("a\nb\nc", "a\nx\nb");
    expect(ops.filter((o) => o.type !== "same")).toEqual([
      { type: "add", text: "x" },
      { type: "del", text: "c" },
    ]);
  });
  it("空文字を扱える", () => {
    expect(diffStats(diffLines("", "a\nb"))).toEqual({ added: 2, removed: 0 });
    expect(diffStats(diffLines("a", ""))).toEqual({ added: 0, removed: 1 });
  });
});
