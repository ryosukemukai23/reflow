import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { convertZip, targetExists, ZipConvertError } from "./convert-zip";
import type { ConvertOptions } from "./types";

const base: ConvertOptions = {
  format: "rootRelative",
  origin: "https://example.com",
  ownHosts: ["example.com"],
  basePath: "",
  indexMode: "file",
  convertInlineStyle: false,
};

async function makeZip(files: Record<string, string>): Promise<Uint8Array> {
  const zip = new JSZip();
  for (const [name, data] of Object.entries(files)) zip.file(name, data);
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}

describe("missingTarget", () => {
  it("存在しない参照先を、重複なしで警告する", async () => {
    const zip = await makeZip({
      "index.html": '<img src="img/none.png"><img src="img/none.png"><img src="img/a.png">',
      "img/a.png": "x",
    });
    const r = await convertZip(zip, base);
    expect(r.warnings).toEqual([{ code: "missingTarget", file: "index.html", detail: "/img/none.png" }]);
  });

  it("ディレクトリ・ルート・末尾スラッシュなしは index.html があれば存在とみなす", async () => {
    const zip = await makeZip({
      "index.html": '<a href="/about/">a</a><a href="/about">b</a><a href="/">c</a>',
      "about/index.html": "",
    });
    const r = await convertZip(zip, base);
    expect(r.warnings).toEqual([]);
  });

  it("CSS 内の参照先も警告する", async () => {
    const zip = await makeZip({ "index.html": "", "css/style.css": ".a{background:url(../img/x.png)}" });
    const r = await convertZip(zip, base);
    expect(r.warnings).toEqual([{ code: "missingTarget", file: "css/style.css", detail: "/img/x.png" }]);
  });

  it("外部URLは警告しない", async () => {
    const zip = await makeZip({ "index.html": '<a href="https://other.example/x">x</a>' });
    expect((await convertZip(zip, base)).warnings).toEqual([]);
  });
});

describe("targetExists", () => {
  it("パターンごとに判定する", () => {
    const files = new Set(["a.html", "d/index.html", "index.htm"]);
    expect(targetExists("a.html", files)).toBe(true);
    expect(targetExists("d", files)).toBe(true);
    expect(targetExists("d/", files)).toBe(true);
    expect(targetExists("", files)).toBe(true);
    expect(targetExists("b.html", files)).toBe(false);
    expect(targetExists("x/", files)).toBe(false);
  });
});

describe("解凍後サイズの上限", () => {
  it("上限を超えると extractedTooLarge", async () => {
    const zip = await makeZip({ "big.txt": "a".repeat(5000) });
    let code = "no error";
    try {
      await convertZip(zip, base, { maxUncompressedBytes: 1000 });
    } catch (e) {
      if (e instanceof ZipConvertError) code = e.code;
    }
    expect(code).toBe("extractedTooLarge");
  });

  it("上限内なら通る", async () => {
    const zip = await makeZip({ "a.txt": "a".repeat(500) });
    const r = await convertZip(zip, base, { maxUncompressedBytes: 1000 });
    expect(r.counts.total).toBe(0);
  });
});
