import { describe, expect, it } from "vitest";
import { cloneCommand, shellQuote, validateClone } from "./command";

const base = { url: "https://example.com/", pages: 1, delay: 5, name: "site" };

describe("clone command", () => {
  it("検証: 不正な値を弾く", () => {
    expect(validateClone(base)).toBeNull();
    expect(validateClone({ ...base, url: "ftp://x" })).not.toBeNull();
    expect(validateClone({ ...base, pages: 99 })).not.toBeNull();
    expect(validateClone({ ...base, delay: 1 })).not.toBeNull();
    expect(validateClone({ ...base, name: "../x" })).not.toBeNull();
    expect(validateClone({ ...base, name: ".." })).not.toBeNull();
  });
  it("シェル用にエスケープする", () => {
    expect(shellQuote("a'b")).toBe("'a'\\''b'");
    expect(cloneCommand(base)).toBe(
      "npm run clone -- 'https://example.com/' --pages 1 --delay 5 --out clone-out/site",
    );
  });
});
