import { describe, expect, it } from "vitest";
import { SITEMAP_DEFAULTS, buildSitemapCommand, validateSitemap } from "./command";

const ok = { ...SITEMAP_DEFAULTS, url: "https://a.com/" };

describe("validateSitemap", () => {
  it("正しい入力は通す", () => {
    expect(validateSitemap(ok)).toBeNull();
    expect(validateSitemap({ ...ok, base: "https://b.com/", pages: 200, delay: 600 })).toBeNull();
  });

  it("URL は http(s) だけ", () => {
    expect(validateSitemap({ ...ok, url: "" })).toBe("sitemap.errUrl");
    expect(validateSitemap({ ...ok, url: "ftp://a.com/" })).toBe("sitemap.errUrl");
  });

  it("ページ数は 1〜200、間隔は 3〜600、base は http(s)", () => {
    expect(validateSitemap({ ...ok, pages: 0 })).toBe("sitemap.errPages");
    expect(validateSitemap({ ...ok, pages: 201 })).toBe("sitemap.errPages");
    expect(validateSitemap({ ...ok, delay: 2 })).toBe("sitemap.errDelay");
    expect(validateSitemap({ ...ok, base: "javascript:alert(1)" })).toBe("sitemap.errBase");
  });
});

describe("buildSitemapCommand", () => {
  it("base と --no-compare は指定したときだけ付く", () => {
    expect(buildSitemapCommand(ok)).toBe("npm run sitemap -- 'https://a.com/' --pages 50 --delay 3");
    const c = buildSitemapCommand({ ...ok, base: "https://b.com/", compare: false });
    expect(c).toContain("--base 'https://b.com/'");
    expect(c).toContain("--no-compare");
  });
});
