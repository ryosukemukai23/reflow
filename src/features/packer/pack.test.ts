import { describe, expect, it } from "vitest";
import { commonRoot, inlineHtml, resolvePath } from "./pack";

describe("resolvePath", () => {
  it("相対パスを解決する", () => {
    expect(resolvePath("css", "../img/a.png")).toBe("img/a.png");
    expect(resolvePath("", "./style.css?v=1")).toBe("style.css");
  });
  it("外部URLとdata:はnull", () => {
    expect(resolvePath("", "https://x.com/a.css")).toBeNull();
    expect(resolvePath("", "//cdn.x.com/a.js")).toBeNull();
    expect(resolvePath("", "data:image/png;base64,AAA")).toBeNull();
  });
});

describe("inlineHtml", () => {
  const files = [
    { path: "style.css", text: "body{background:url(img/bg.png)}" },
    { path: "app.js", text: "console.log('</script>')" },
    { path: "img/bg.png", dataUrl: "data:image/png;base64,BG" },
    { path: "img/a.png", dataUrl: "data:image/png;base64,A" },
  ];
  it("CSS・JS・画像を埋め込む", () => {
    const html =
      '<link rel="stylesheet" href="style.css"><script src="app.js"></script><img src="img/a.png" alt="">';
    const r = inlineHtml(html, files);
    expect(r.html).toContain("<style>");
    expect(r.html).toContain('url("data:image/png;base64,BG")');
    expect(r.html).not.toContain('src="app.js"');
    expect(r.html).toContain("<\\/script");
    expect(r.html).toContain('src="data:image/png;base64,A"');
    expect(r.inlined).toBe(3);
    expect(r.warnings).toEqual([]);
  });
  it("見つからないファイルは警告、外部URLは残す", () => {
    const r = inlineHtml(
      '<link rel="stylesheet" href="none.css"><script src="https://cdn.x.com/a.js"></script>',
      files,
    );
    expect(r.warnings.length).toBe(2);
    expect(r.html).toContain("https://cdn.x.com/a.js");
  });
});

describe("commonRoot", () => {
  it("共通の最上位フォルダを返す", () => {
    expect(commonRoot(["site/index.html", "site/css/a.css"])).toBe("site/");
  });
  it("共通でなければ空文字", () => {
    expect(commonRoot(["index.html", "a.css"])).toBe("");
    expect(commonRoot(["a/x.html", "b/y.css"])).toBe("");
    expect(commonRoot([])).toBe("");
  });
});
