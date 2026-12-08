import { describe, expect, it } from "vitest";
import {
  applyBase,
  buildSitemap,
  findCanonical,
  findLinks,
  isNoindex,
  judgePage,
  normalizeUrl,
  preCheck,
  type Fetched,
} from "./rules";

const HOST = "a.com";
const page = (over: Partial<Fetched>): Fetched => ({
  url: "https://a.com/x/",
  finalUrl: "https://a.com/x/",
  status: 200,
  contentType: "text/html; charset=utf-8",
  robotsHeader: null,
  html: "<html><head></head><body></body></html>",
  ...over,
});

describe("normalizeUrl / preCheck", () => {
  it("# を捨て、相対URLを絶対にする", () => {
    expect(normalizeUrl("../b#top", "https://a.com/x/y")).toBe("https://a.com/b");
    expect(normalizeUrl("mailto:x@a.com")).toBeNull();
  });

  it("別ホスト・クエリ・管理画面を除外する", () => {
    expect(preCheck("https://www.a.com/", HOST)).toBe("external");
    expect(preCheck("https://a.com/?p=1", HOST)).toBe("query");
    expect(preCheck("https://a.com/wp-admin/", HOST)).toBe("admin-path");
    expect(preCheck("https://a.com/news/feed/", HOST)).toBe("admin-path");
    expect(preCheck("https://a.com/about/", HOST)).toBeNull();
  });
});

describe("HTML の解析", () => {
  it("リンクを拾い、mailto や重複を捨てる", () => {
    const html =
      '<a href="/b">b</a><a href=\'c.html\'>c</a><a href="mailto:x@a.com">m</a><a href="/b#x">b2</a><abbr title="x">y</abbr>';
    expect(findLinks(html, "https://a.com/x/")).toEqual([
      "https://a.com/b",
      "https://a.com/x/c.html",
    ]);
  });

  it("noindex をヘッダーと meta から読む（属性の順は問わない）", () => {
    expect(isNoindex("noindex, nofollow", "")).toBe(true);
    expect(isNoindex(null, '<meta content="noindex" name="robots">')).toBe(true);
    expect(isNoindex(null, '<meta name="description" content="noindex">')).toBe(false);
  });

  it("canonical を絶対URLで返す", () => {
    expect(findCanonical('<link href="/y/" rel="canonical">', "https://a.com/x/")).toBe(
      "https://a.com/y/",
    );
  });
});

describe("judgePage", () => {
  it("200 の HTML は載せる", () => {
    expect(judgePage(page({}), HOST).reason).toBeNull();
  });

  it("エラー・HTML以外・noindex を除外する", () => {
    expect(judgePage(page({ status: 404 }), HOST).reason).toBe("http-error");
    expect(judgePage(page({ contentType: "application/pdf" }), HOST).reason).toBe("not-html");
    expect(judgePage(page({ robotsHeader: "noindex" }), HOST).reason).toBe("noindex");
  });

  it("リダイレクトは行き先で判定し、別ホストなら除外する", () => {
    expect(judgePage(page({ finalUrl: "https://b.com/" }), HOST).reason).toBe(
      "redirect-external",
    );
    expect(judgePage(page({ finalUrl: "https://a.com/z/" }), HOST)).toEqual({
      url: "https://a.com/z/",
      reason: null,
    });
  });

  it("canonical が別URLなら除外し、canonical を返す", () => {
    const j = judgePage(page({ html: '<link rel="canonical" href="https://a.com/y/">' }), HOST);
    expect(j).toEqual({
      url: "https://a.com/x/",
      reason: "canonical-other",
      canonical: "https://a.com/y/",
    });
  });
});

describe("出力", () => {
  it("--base でドメインを置き換える", () => {
    expect(applyBase("https://test.a.com/x/?q", "https://a.com/")).toBe("https://a.com/x/?q");
  });

  it("XML をエスケープする", () => {
    const xml = buildSitemap(["https://a.com/?a=1&b=2"]);
    expect(xml).toContain("<loc>https://a.com/?a=1&amp;b=2</loc>");
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
  });
});
