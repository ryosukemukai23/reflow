import { describe, expect, it } from "vitest";
import { stripComments } from "./strip";

const lines = (...l: string[]) => l.join("\n");

describe("stripComments", () => {
  it("JS: 行コメントと複数行コメントを消し、空になった行も消す", () => {
    const r = stripComments(lines("const a = 1; // note", "/* block", "more */", "const b = 2;", ""), "js");
    expect(r.output).toBe(lines("const a = 1;", "const b = 2;", ""));
    expect(r.removed).toBe(2);
  });

  it("JS: 文字列の中の // は消さない", () => {
    expect(stripComments('const u = "https://example.com"; // x', "js").output).toBe(
      'const u = "https://example.com";',
    );
    expect(stripComments("const t = `a // b ${x}`; // c", "js").output).toBe("const t = `a // b ${x}`;");
  });

  it("JS: 正規表現と割り算を見分ける", () => {
    expect(stripComments(String.raw`const r = /https?:\/\//; // x`, "js").output).toBe(
      String.raw`const r = /https?:\/\//;`,
    );
    expect(stripComments(lines('const r = /"/; // x', "const s = 1;"), "js").output).toBe(
      lines('const r = /"/;', "const s = 1;"),
    );
    expect(stripComments("const a = b / c; // x", "js").output).toBe("const a = b / c;");
  });

  it("Java/C: 文字リテラルとテキストブロックの中は消さない", () => {
    expect(stripComments(lines("char c = '/'; // x", 'String s = "a//b";', ""), "clike").output).toBe(
      lines("char c = '/';", 'String s = "a//b";', ""),
    );
    const block = lines('String t = """', "// keep", '""";');
    expect(stripComments(block, "clike")).toEqual({ output: block, removed: 0 });
  });

  it("PHP: // と # を消し、属性 #[...] は残す", () => {
    const r = stripComments(lines("<?php", "#[Attr]", "$a = 1; // y", "# z", ""), "php");
    expect(r.output).toBe(lines("<?php", "#[Attr]", "$a = 1;", ""));
    expect(r.removed).toBe(2);
  });

  it("Python: # を消し、文字列の中の # は残す", () => {
    expect(stripComments('x = "#tag"  # note', "python").output).toBe('x = "#tag"');
  });

  it("Python: 単独の三重引用符だけ docstring として消す", () => {
    expect(stripComments(lines("def f():", '    """doc"""', "    return 1", ""), "python").output).toBe(
      lines("def f():", "    return 1", ""),
    );
    const assigned = 'x = """a # b"""\n';
    expect(stripComments(assigned, "python")).toEqual({ output: assigned, removed: 0 });
  });

  it("Ruby: # と =begin 〜 =end を消す", () => {
    const r = stripComments(lines("a = 1 # x", "=begin", "notes", "=end", "b = 2", ""), "ruby");
    expect(r.output).toBe(lines("a = 1", "b = 2", ""));
    expect(r.removed).toBe(2);
  });

  it("HTML: コメントを消し、条件付きコメントと script の中は残す", () => {
    const input = lines(
      "<!-- a -->",
      "<div></div>",
      "<!--[if IE]><p>x</p><![endif]-->",
      '<script>var a = "<!-- keep -->";</script>',
    );
    const r = stripComments(input, "html");
    expect(r.output).toBe(
      lines("<div></div>", "<!--[if IE]><p>x</p><![endif]-->", '<script>var a = "<!-- keep -->";</script>'),
    );
    expect(r.removed).toBe(1);
  });

  it("CSS: コメントを消し、文字列の中は残す", () => {
    const r = stripComments(lines("a { color: red; /* c */ }", "/* x */", 'b { content: "/* keep */"; }'), "css");
    expect(r.output).toBe(lines("a { color: red;  }", 'b { content: "/* keep */"; }'));
    expect(r.removed).toBe(2);
  });

  it("改行コード CRLF を保つ", () => {
    expect(stripComments("a // x\r\nb\r\n", "js").output).toBe("a\r\nb\r\n");
  });

  it("閉じていない複数行コメントは最後まで消す", () => {
    expect(stripComments("a\n/* x", "js").output).toBe("a");
  });

  it("コメントが無ければ、空行も含めて変えない", () => {
    const code = "const a = 1;\n\n\nb";
    expect(stripComments(code, "js")).toEqual({ output: code, removed: 0 });
  });
});
