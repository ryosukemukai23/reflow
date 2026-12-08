import { describe, expect, it } from "vitest";
import { rewriteCssUrls, rewriteHtmlExtras, rewriteSrcset } from "./rewrite";

const saved: Record<string, string> = {
  "https://a.com/img/a.png": "assets/img/a.png",
  "https://a.com/img/b.png": "assets/img/b.png",
};
const lookup = (v: string) => saved[new URL(v, "https://a.com/").href];
const rel = (local: string) => "./" + local;

describe("rewriteSrcset", () => {
  it("保存できた候補だけをローカルパスにし、記述子は残す", () => {
    expect(rewriteSrcset("/img/a.png 1x, /img/c.png 2x", lookup, rel)).toBe(
      "./assets/img/a.png 1x, /img/c.png 2x",
    );
  });

  it("全部保存できていれば全部置き換える", () => {
    expect(rewriteSrcset("/img/a.png 480w, /img/b.png 800w", lookup, rel)).toBe(
      "./assets/img/a.png 480w, ./assets/img/b.png 800w",
    );
  });

  it("保存できた候補が無ければそのまま", () => {
    expect(rewriteSrcset("/x.png 1x", lookup, rel)).toBe("/x.png 1x");
  });
});

describe("rewriteCssUrls", () => {
  it("引用符付きで置き換え、data: と未保存はそのまま", () => {
    expect(rewriteCssUrls("a{background:url(/img/a.png)}", lookup, rel)).toBe(
      'a{background:url("./assets/img/a.png")}',
    );
    expect(rewriteCssUrls("a{background:url(data:image/png;base64,xx)}", lookup, rel)).toBe(
      "a{background:url(data:image/png;base64,xx)}",
    );
    expect(rewriteCssUrls("a{background:url(/none.png)}", lookup, rel)).toBe(
      "a{background:url(/none.png)}",
    );
  });

  it("quote=false なら引用符を付けない", () => {
    expect(rewriteCssUrls("background:url(/img/a.png)", lookup, rel, false)).toBe(
      "background:url(./assets/img/a.png)",
    );
  });
});

describe("rewriteHtmlExtras", () => {
  it("srcset、style 属性、style タグをまとめて書き換える", () => {
    const html =
      '<img srcset="/img/a.png 1x, /img/b.png 2x">' +
      '<div style="background:url(/img/a.png)"></div>' +
      "<style>.x{background:url(/img/b.png)}</style>";
    expect(rewriteHtmlExtras(html, lookup, rel)).toBe(
      '<img srcset="./assets/img/a.png 1x, ./assets/img/b.png 2x">' +
        '<div style="background:url(./assets/img/a.png)"></div>' +
        '<style>.x{background:url("./assets/img/b.png")}</style>',
    );
  });
});
