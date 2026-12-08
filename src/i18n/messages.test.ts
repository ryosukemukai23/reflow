import { describe, expect, it } from "vitest";
import { en, ja, translate } from "./messages";

describe("messages", () => {
  it("日本語と英語のキーが一致し、空の文言がない", () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(ja).sort());
    for (const value of Object.values(ja)) expect(value).not.toBe("");
    for (const value of Object.values(en)) expect(value).not.toBe("");
  });

  it("{n} を差し込める", () => {
    expect(translate("ja", "privacy.found", { n: 3 })).toBe("3 件を検出");
    expect(translate("en", "privacy.found", { n: 3 })).toBe("3 found");
  });

  it("差し込みなしでもそのまま返す", () => {
    expect(translate("en", "common.copy")).toBe("Copy");
  });
});
