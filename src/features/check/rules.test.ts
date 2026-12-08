import { describe, expect, it } from "vitest";
import {
  countBySeverity,
  dedupe,
  exitCode,
  findTestUrls,
  hasHorizontalScroll,
  hasNoindex,
  isTestHost,
  resourceSeverity,
  type Finding,
} from "./rules";

describe("isTestHost", () => {
  it("テスト用らしいホストを検出する", () => {
    for (const h of [
      "test.medibody.info",
      "localhost",
      "127.0.0.1",
      "192.168.1.5",
      "foo.local",
      "staging.example.com",
      "dev-site.example.com",
    ]) {
      expect(isTestHost(h), h).toBe(true);
    }
  });

  it("本番らしいホストは検出しない", () => {
    for (const h of ["example.com", "medibody.info", "10.example.com", "testing.example.com"]) {
      expect(isTestHost(h), h).toBe(false);
    }
  });

  it("追加ホストを指定できる", () => {
    expect(isTestHost("mysite-stage.example.com")).toBe(false);
    expect(isTestHost("mysite-stage.example.com", ["mysite-stage.example.com"])).toBe(true);
  });
});

describe("findTestUrls", () => {
  it("絶対URLのテストホストだけを拾う", () => {
    const raw = [
      "https://test.example.com/a.png",
      "/about",
      "https://example.com/",
      "http://localhost:3000/x",
      "//stg.example.com/x.js",
      "mailto:a@example.com",
      "https://test.example.com/a.png",
    ];
    expect(findTestUrls(raw)).toEqual([
      "https://test.example.com/a.png",
      "http://localhost:3000/x",
      "//stg.example.com/x.js",
    ]);
  });
});

describe("hasNoindex", () => {
  it("metaとX-Robots-Tagの noindex を検出する", () => {
    expect(hasNoindex(["noindex, nofollow"], null)).toBe(true);
    expect(hasNoindex(["none"], null)).toBe(true);
    expect(hasNoindex(["NOINDEX"], null)).toBe(true);
    expect(hasNoindex([], "noindex")).toBe(true);
    expect(hasNoindex([], "googlebot: noindex")).toBe(true);
  });

  it("noindex がなければ検出しない", () => {
    expect(hasNoindex(["index, follow"], null)).toBe(false);
    expect(hasNoindex(["max-snippet:-1"], null)).toBe(false);
    expect(hasNoindex([], null)).toBe(false);
  });
});

describe("hasHorizontalScroll", () => {
  it("1pxの誤差は許す", () => {
    expect(hasHorizontalScroll(375, 375)).toBe(false);
    expect(hasHorizontalScroll(375, 376)).toBe(false);
    expect(hasHorizontalScroll(375, 420)).toBe(true);
  });
});

describe("resourceSeverity", () => {
  it("同じホストは error、外部は warn", () => {
    expect(resourceSeverity("https://a.com/x.css", "https://a.com/")).toBe("error");
    expect(resourceSeverity("https://cdn.other.com/x.js", "https://a.com/")).toBe("warn");
    expect(resourceSeverity("not a url", "https://a.com/")).toBe("warn");
  });
});

describe("dedupe / counts / exitCode", () => {
  const f = (over: Partial<Finding>): Finding => ({
    code: "resource-failed",
    severity: "error",
    url: "https://a.com/",
    ...over,
  });

  it("同じ指摘は1件にまとめる", () => {
    const list = [f({ detail: "x 404" }), f({ detail: "x 404" }), f({ detail: "y 404" })];
    expect(dedupe(list)).toHaveLength(2);
  });

  it("重大度ごとに数え、error があれば終了コード1", () => {
    const list = [f({}), f({ severity: "warn", detail: "w" }), f({ severity: "info", detail: "i" })];
    expect(countBySeverity(list)).toEqual({ error: 1, warn: 1, info: 1 });
    expect(exitCode(list)).toBe(1);
    expect(exitCode([f({ severity: "warn" })])).toBe(0);
    expect(exitCode([])).toBe(0);
  });
});
