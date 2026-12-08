import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { MAX_TEXT_BYTES, MAX_ZIP_BYTES } from "./constants";
import { convertZip, isUnsafePath, ZipConvertError } from "./convert-zip";
import type { ConvertOptions } from "./types";

const base: ConvertOptions = {
  format: "rootRelative",
  origin: "https://example.com",
  ownHosts: ["example.com"],
  basePath: "",
  indexMode: "file",
  convertInlineStyle: false,
};

async function makeZip(files: Record<string, string | Uint8Array>): Promise<Uint8Array> {
  const zip = new JSZip();
  for (const [name, data] of Object.entries(files)) zip.file(name, data);
  return zip.generateAsync({ type: "uint8array" });
}

async function readText(output: Uint8Array, name: string): Promise<string> {
  const zip = await JSZip.loadAsync(output);
  const f = zip.file(name);
  if (!f) throw new Error("missing " + name);
  return f.async("string");
}

async function codeOf(p: Promise<unknown>): Promise<string> {
  try {
    await p;
  } catch (e) {
    if (e instanceof ZipConvertError) return e.code;
    throw e;
  }
  return "no error";
}

describe("convertZip", () => {
  it("HTML と CSS を変換し、それ以外のファイルはそのまま残す", async () => {
    const png = new Uint8Array([137, 80, 78, 71, 0, 1, 2, 255]);
    const zip = await makeZip({
      "about/index.html": '<link rel="stylesheet" href="../css/style.css">',
      "css/style.css": ".a{background:url(../img/a.png)}",
      "img/a.png": png,
    });
    const r = await convertZip(zip, base);
    expect(await readText(r.output, "about/index.html")).toContain('href="/css/style.css"');
    expect(await readText(r.output, "css/style.css")).toContain("url(/img/a.png)");
    const out = await JSZip.loadAsync(r.output);
    expect([...(await out.file("img/a.png")!.async("uint8array"))]).toEqual([...png]);
    expect(r.counts).toEqual({ html: 1, css: 1, inline: 0, total: 2 });
    expect(r.changes.map((c) => c.file).sort()).toEqual(["about/index.html", "css/style.css"]);
  });

  it("変更のないファイルは内容が変わらない", async () => {
    const html = '<a href="https://other.example/">x</a>';
    const r = await convertZip(await makeZip({ "index.html": html }), base);
    expect(await readText(r.output, "index.html")).toBe(html);
    expect(r.counts.total).toBe(0);
  });

  it("UTF-8 でないファイルは変更せず nonUtf8 を警告する", async () => {
    const bytes = new Uint8Array([0xff, 0xfe, 0x41, 0x00]);
    const r = await convertZip(await makeZip({ "bad.html": bytes }), base);
    expect(r.warnings).toEqual([{ code: "nonUtf8", file: "bad.html" }]);
    const out = await JSZip.loadAsync(r.output);
    expect([...(await out.file("bad.html")!.async("uint8array"))]).toEqual([...bytes]);
  });

  it("大きすぎるテキストは変更せず tooLargeText を警告する", async () => {
    const big = "a".repeat(MAX_TEXT_BYTES + 1);
    const r = await convertZip(await makeZip({ "big.css": big }), base);
    expect(r.warnings).toEqual([{ code: "tooLargeText", file: "big.css" }]);
    expect((await readText(r.output, "big.css")).length).toBe(big.length);
  });

  it("HTML の警告にファイル名が付く", async () => {
    const r = await convertZip(await makeZip({ "index.html": "", "p/a.html": '<base href="/x/">' }), base);
    expect(r.warnings).toEqual([{ code: "baseTag", file: "p/a.html" }]);
  });

  it("ZIP でないデータは invalidZip", async () => {
    expect(await codeOf(convertZip(new Uint8Array([1, 2, 3, 4]), base))).toBe("invalidZip");
  });

  it("ファイルが無い ZIP は emptyZip", async () => {
    const empty = await new JSZip().generateAsync({ type: "uint8array" });
    expect(await codeOf(convertZip(empty, base))).toBe("emptyZip");
  });

  it("サイズ上限を超えると zipTooLarge", async () => {
    const fake = { byteLength: MAX_ZIP_BYTES + 1 } as unknown as Uint8Array;
    expect(await codeOf(convertZip(fake, base))).toBe("zipTooLarge");
  });
});

describe("isUnsafePath", () => {
  it("危険なパスを判定する", () => {
    for (const p of ["../a.html", "a/../../b.html", "/etc/a.html", "C:/a.html", "a\\b.html", ""]) {
      expect(isUnsafePath(p)).toBe(true);
    }
    for (const p of ["a.html", "a/b/c.css", "a/..b/c.css", "a/b..c.css"]) {
      expect(isUnsafePath(p)).toBe(false);
    }
  });
});
