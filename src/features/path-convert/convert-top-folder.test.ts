import { describe, expect, it } from "vitest";
import { detectTopFolder } from "./convert-zip";

describe("detectTopFolder", () => {
  it("全ファイルが1つのフォルダの下にあれば、そのフォルダを返す", () => {
    expect(detectTopFolder(["site/index.html", "site/img/a.png"])).toBe("site/");
    expect(detectTopFolder(["site/index.html"])).toBe("site/");
  });

  it("直下にファイルがあるときは null（index.html と img/ が並ぶ普通の形）", () => {
    expect(detectTopFolder(["index.html", "img/a.png"])).toBeNull();
    expect(detectTopFolder(["index.html", "site/a.png"])).toBeNull();
  });

  it("トップのフォルダが複数あるときは null", () => {
    expect(detectTopFolder(["a/index.html", "b/index.html"])).toBeNull();
  });

  it("__MACOSX/ と .DS_Store は数えない", () => {
    expect(
      detectTopFolder([
        "site/index.html",
        "site/.DS_Store",
        "__MACOSX/site/._index.html",
        ".DS_Store",
      ]),
    ).toBe("site/");
  });

  it("数えるファイルが無いときは null", () => {
    expect(detectTopFolder([".DS_Store", "__MACOSX/a"])).toBeNull();
  });

  it("危険なパスは数えない", () => {
    expect(detectTopFolder(["site/index.html", "../evil.txt"])).toBe("site/");
  });
});
