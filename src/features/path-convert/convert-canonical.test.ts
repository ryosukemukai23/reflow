import { describe, expect, it } from "vitest";
import { convertHtmlFile } from "./convert-file";
import type { ConvertOptions, IndexMode, OutputFormat } from "./types";

const FORMATS: OutputFormat[] = ["relative", "rootRelative", "absolute"];
const MODES: IndexMode[] = ["directory", "file"];

describe("canonical は出力形式に関係なく同じ結果になる", () => {
  for (const format of FORMATS) {
    for (const indexMode of MODES) {
      it(`${format} / ${indexMode}`, () => {
        const opts: ConvertOptions = {
          format,
          origin: "https://example.com",
          ownHosts: ["example.com"],
          basePath: "",
          indexMode,
          convertInlineStyle: false,
        };
        const r = convertHtmlFile('<link rel="canonical" href="/about/">', "about/index.html", opts);
        const expected = indexMode === "directory" ? "https://example.com/about/" : "https://example.com/about/index.html";
        expect(r.text).toContain('href="' + expected + '"');
      });
    }
  }
});
