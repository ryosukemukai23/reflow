import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { convertZip } from "./convert-zip";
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

async function readText(output: Uint8Array, name: string): Promise<string> {
  const zip = await JSZip.loadAsync(output);
  const file = zip.file(name);
  if (!file) throw new Error("not found: " + name);
  return file.async("string");
}

const HTML = '<img src="img/a.png"><img src="img/none.png">';

describe("トップフォルダ付き ZIP", () => {
  it("トップフォルダをルートとして扱い、ルート相対に site/ が入らない", async () => {
    const zip = await makeZip({ "site/index.html": HTML, "site/img/a.png": "x" });
    const r = await convertZip(zip, base);
    const html = await readText(r.output, "site/index.html");

    expect(html).toContain('src="/img/a.png"');
    expect(html).not.toContain("/site/");
  });

  it("出力 ZIP のフォルダ構成は元のまま", async () => {
    const zip = await makeZip({ "site/index.html": HTML, "site/img/a.png": "x" });
    const r = await convertZip(zip, base);
    const out = await JSZip.loadAsync(r.output);

    expect(Object.keys(out.files).filter((n) => !out.files[n]!.dir).sort()).toEqual([
      "site/img/a.png",
      "site/index.html",
    ]);
  });

  it("警告は topFolderRoot と、site/ を除いた場所の missingTarget", async () => {
    const zip = await makeZip({ "site/index.html": HTML, "site/img/a.png": "x" });
    const r = await convertZip(zip, base);

    expect(r.warnings).toEqual([
      { code: "topFolderRoot", file: "site/" },
      { code: "missingTarget", file: "index.html", detail: "/img/none.png" },
    ]);
  });

  it("__MACOSX 付きでもトップフォルダとして扱う", async () => {
    const zip = await makeZip({
      "site/index.html": HTML,
      "site/img/a.png": "x",
      "__MACOSX/site/._index.html": "x",
      ".DS_Store": "x",
    });
    const r = await convertZip(zip, base);

    expect(r.warnings.map((w) => w.code)).toContain("topFolderRoot");
    expect(await readText(r.output, "site/index.html")).toContain('src="/img/a.png"');
  });

  it("トップフォルダが無い通常の形では、これまでと同じ（案内も出ない）", async () => {
    const zip = await makeZip({ "index.html": HTML, "img/a.png": "x" });
    const r = await convertZip(zip, base);

    expect(r.warnings).toEqual([
      { code: "missingTarget", file: "index.html", detail: "/img/none.png" },
    ]);
    expect(await readText(r.output, "index.html")).toContain('src="/img/a.png"');
  });
});
