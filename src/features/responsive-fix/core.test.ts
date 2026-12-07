import { describe, expect, it } from "vitest";
import { applyFix, countIssues, generateCss, type ScanResult } from "./core";
import { runFix } from "./runner";

const w = (over: Partial<ScanResult[number]> = {}): ScanResult[number] => ({
  horizontalScroll: false,
  overflowing: [],
  smallTargets: 0,
  smallText: 0,
  hasViewport: true,
  ...over,
});

describe("generateCss", () => {
  it("種類ごとに適切なルールを出す", () => {
    const res: ScanResult = {
      375: w({
        overflowing: [
          { s: ".a", kind: "flex" },
          { s: "img", kind: "media" },
        ],
      }),
    };
    const css = generateCss(res, [375], true);
    expect(css).toContain("@media (max-width:375px)");
    expect(css).toContain(".a{flex-wrap:wrap}");
    expect(css).toContain("img{max-width:100%;height:auto}");
  });
  it("同一セレクタは重複させない", () => {
    const o = { s: ".x", kind: "box" as const };
    const css = generateCss({ 375: w({ overflowing: [o, o] }) }, [375], false);
    expect(css.match(/\.x\{/g)).toHaveLength(1);
  });
});

describe("applyFix", () => {
  it("fix=false なら変更しない", () => expect(applyFix("<p>a</p>", "x{}", false)).toBe("<p>a</p>"));
  it("viewport と style を注入する", () => {
    const out = applyFix("<html><head></head><body></body></html>", "a{b:c}", true);
    expect(out).toContain('name="viewport"');
    expect(out).toContain('<style id="rfix">a{b:c}</style></head>');
  });
  it("既存のviewportは重複させない", () => {
    const html = '<head><meta name="viewport" content="x"></head>';
    expect(applyFix(html, "", true).match(/viewport/g)).toHaveLength(1);
  });
});

describe("runFix", () => {
  it("CSS適用で問題が消えれば1ラウンドで終了する", async () => {
    const scan = async (css: string): Promise<ScanResult> => ({
      375: w({ overflowing: css ? [] : [{ s: ".a", kind: "box" }] }),
    });
    const report = await runFix(scan, [375]);
    expect(report.steps).toEqual([{ round: 1, before: 1, after: 0 }]);
    expect(countIssues(report.after)).toBe(0);
  });
  it("問題がなければ何も生成しない", async () => {
    const report = await runFix(async () => ({ 375: w() }), [375]);
    expect(report.css).toBe("");
    expect(report.steps).toHaveLength(0);
  });
  it("直らない場合は最大ラウンドで止まる", async () => {
    const scan = async (): Promise<ScanResult> => ({ 375: w({ horizontalScroll: true }) });
    const report = await runFix(scan, [375], 2);
    expect(report.steps.length).toBeLessThanOrEqual(2);
  });
});
