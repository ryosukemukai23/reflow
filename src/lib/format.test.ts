import { describe, expect, it } from "vitest";
import { formatSize } from "./format";

describe("formatSize", () => {
  it("B・KB・MB を切り替える", () => {
    expect(formatSize(512, "en-US")).toBe("512 B");
    expect(formatSize(1536, "en-US")).toBe("1.5 KB");
    expect(formatSize(2 * 1024 * 1024, "en-US")).toBe("2.00 MB");
  });

  it("言語の小数点の書式に合わせる", () => {
    expect(formatSize(1536, "de-DE")).toBe("1,5 KB");
  });
});
