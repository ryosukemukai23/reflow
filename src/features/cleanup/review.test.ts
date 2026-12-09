import { describe, expect, it } from "vitest";
import { countHunks } from "../merge/hunks";
import { analyzeCss } from "./analyze";
import { applyCssDecisions, buildCssReview } from "./review";

const ctx = { classes: new Set(["a"]), attributes: new Set<string>(), whitelist: [] as string[] };
const review = (css: string) => {
  const analysis = analyzeCss(css, ctx);
  return { analysis, segments: buildCssReview(css, analysis.cleanedCss) };
};

describe("buildCssReview", () => {
  it("削除がなければ hunk は 0 件で、結果は整理後と同じ", () => {
    const { analysis, segments } = review(".a{color:red}");
    expect(countHunks(segments)).toBe(0);
    expect(applyCssDecisions(segments, [])).toBe(analysis.cleanedCss);
  });

  it("未使用ルールの削除は 1 つの hunk で、採用と却下を選べる", () => {
    const { analysis, segments } = review(".a{color:red}\n.b{color:blue}");
    expect(countHunks(segments)).toBe(1);
    expect(applyCssDecisions(segments, [true])).toBe(analysis.cleanedCss);
    expect(applyCssDecisions(segments, [false])).toContain(".b {");
  });

  it("一部のセレクタだけの削除（.a, .b → .a）も 1 つの hunk", () => {
    const { segments } = review(".a, .b{color:red}");
    expect(countHunks(segments)).toBe(1);
    expect(applyCssDecisions(segments, [true])).not.toContain(".b");
    expect(applyCssDecisions(segments, [false])).toContain(".a, .b {");
  });

  it("隣り合う 2 つの変更も、別々の hunk として個別に選べる", () => {
    const { segments } = review(".a{color:red}\n.b{color:blue}\n.a, .c{margin:0}");
    expect(countHunks(segments)).toBe(2);
    const bOnly = applyCssDecisions(segments, [true, false]);
    expect(bOnly).not.toContain(".b {");
    expect(bOnly).toContain(".a, .c {");
    const cOnly = applyCssDecisions(segments, [false, true]);
    expect(cOnly).toContain(".b {");
    expect(cOnly).not.toContain(".c");
  });
});
