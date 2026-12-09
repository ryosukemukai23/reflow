import { describe, expect, it } from "vitest";
import { scanTags } from "./scan";

const kinds = (html: string) => scanTags(html).issues.map((i) => i.kind);

describe("scanTags", () => {
  it("正しく閉じていれば問題なし", () => {
    expect(scanTags("<div><p>a</p></div>").issues).toEqual([]);
  });

  it("閉じ忘れを、開いた行つきで検出する", () => {
    expect(scanTags("<div>\n<span>text</span>").issues).toEqual([
      { kind: "unclosed", tag: "div", line: 1 },
    ]);
  });

  it("開いていないのに閉じているタグを検出する", () => {
    expect(scanTags("<p>a</p>\n</div>").issues).toEqual([
      { kind: "stray", tag: "div", line: 2 },
    ]);
  });

  it("入れ子の順番違いを、両方の行つきで検出する", () => {
    expect(scanTags("<div>\n<span>\n</div>").issues).toEqual([
      { kind: "misnested", tag: "span", line: 2, closer: "div", endLine: 3 },
    ]);
    expect(kinds("<b><i></b></i>")).toEqual(["misnested", "stray"]);
  });

  it("閉じなくてよいタグ（br・img・input など）は指摘しない", () => {
    expect(kinds('<br><img src="a.png"><input type="text"><hr>')).toEqual([]);
    expect(kinds("<br/><img />")).toEqual([]);
  });

  it("void 要素の閉じタグは検出する", () => {
    expect(scanTags("<br></br>").issues).toEqual([{ kind: "voidEnd", tag: "br", line: 1 }]);
  });

  it("閉じタグを省略できる要素（li・p など）は指摘しない", () => {
    expect(kinds("<ul><li>a<li>b</ul>")).toEqual([]);
    expect(kinds("<p>a<p>b")).toEqual([]);
  });

  it("コメントの中は読まない。閉じていないコメントは検出する", () => {
    expect(kinds("<!-- <div> -->")).toEqual([]);
    expect(scanTags("a\n<!-- x").issues).toEqual([
      { kind: "unterminatedComment", tag: "", line: 2 },
    ]);
  });

  it("script と style の中身はタグとして読まない", () => {
    expect(kinds('<script>if (a<b) { x("<div>") }</script>')).toEqual([]);
    expect(kinds("<style>a > b { color: red }</style>")).toEqual([]);
  });

  it("属性値の中の > や、大文字小文字を正しく扱う", () => {
    expect(kinds('<a title="a>b">x</a>')).toEqual([]);
    expect(kinds("<DIV></div>")).toEqual([]);
  });

  it("自己終了の記法と、タグではない < を誤検出しない", () => {
    expect(kinds('<svg><path d="M0 0"/></svg>')).toEqual([]);
    expect(kinds("<p>a < b</p>")).toEqual([]);
  });

  it("> が無いまま終わるタグを検出する", () => {
    expect(scanTags('<div class="a"').issues).toEqual([
      { kind: "unterminatedTag", tag: "div", line: 1 },
    ]);
  });

  it("開始タグの数を返す", () => {
    expect(scanTags("<div><p>a</p><br></div>").tagCount).toBe(3);
  });
});
