import { describe, expect, it } from "vitest";
import { decodeBase64, encodeBase64 } from "./base64";

const text = (input: string) => {
  const r = decodeBase64(input);
  return r.ok ? r.text : r.error;
};

describe("encodeBase64", () => {
  it("英数字と、2バイト文字を変換する", () => {
    expect(encodeBase64("Hello")).toBe("SGVsbG8=");
    expect(encodeBase64("é")).toBe("w6k=");
    expect(encodeBase64("")).toBe("");
  });

  it("URL セーフ形式は、+ と / を置き換えて = を付けない", () => {
    expect(encodeBase64("??>")).toBe("Pz8+");
    expect(encodeBase64("??>", true)).toBe("Pz8-");
    expect(encodeBase64("???")).toBe("Pz8/");
    expect(encodeBase64("???", true)).toBe("Pz8_");
    expect(encodeBase64("a")).toBe("YQ==");
    expect(encodeBase64("a", true)).toBe("YQ");
  });
});

describe("decodeBase64", () => {
  it("標準形式、= なし、URL セーフ形式、空白・改行つきを読む", () => {
    expect(text("SGVsbG8=")).toBe("Hello");
    expect(text("SGVsbG8")).toBe("Hello");
    expect(text("Pz8-")).toBe("??>");
    expect(text("SGVs\nbG8=\n")).toBe("Hello");
    expect(text("")).toBe("");
  });

  it("日本語・絵文字・長い文字列を往復できる", () => {
    for (const original of ["あいうえお😀", "日本語".repeat(40000)]) {
      expect(text(encodeBase64(original))).toBe(original);
      expect(text(encodeBase64(original, true))).toBe(original);
    }
  });

  it("Base64 として読めないものは invalid", () => {
    expect(text("!!!!")).toBe("invalid");
    expect(text("A")).toBe("invalid");
    expect(text("ab=c")).toBe("invalid");
  });

  it("文字列として読めないデータは notText", () => {
    expect(text("/w==")).toBe("notText");
  });
});
