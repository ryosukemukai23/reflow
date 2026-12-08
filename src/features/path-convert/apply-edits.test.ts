import { describe, expect, it } from "vitest";
import { applyEdits } from "./apply-edits";

describe("applyEdits", () => {
  it("returns the text unchanged when there are no edits", () => {
    expect(applyEdits("abc", [])).toBe("abc");
  });

  it("applies edits regardless of the order they are given", () => {
    const text = "0123456789";
    const edits = [
      { start: 1, end: 3, text: "AAAA" },
      { start: 6, end: 8, text: "B" },
    ];
    expect(applyEdits(text, edits)).toBe("0AAAA345B89");
    expect(applyEdits(text, [...edits].reverse())).toBe("0AAAA345B89");
  });

  it("supports insertion and deletion", () => {
    expect(applyEdits("abc", [{ start: 1, end: 1, text: "X" }])).toBe("aXbc");
    expect(applyEdits("abc", [{ start: 1, end: 2, text: "" }])).toBe("ac");
  });

  it("keeps multi-byte text intact", () => {
    expect(applyEdits("あ/い", [{ start: 2, end: 3, text: "う" }])).toBe("あ/う");
  });

  it.each([
    [{ start: -1, end: 1, text: "" }],
    [{ start: 2, end: 1, text: "" }],
    [{ start: 1, end: 9, text: "" }],
  ])("throws on an invalid range", (edit) => {
    expect(() => applyEdits("abc", [edit])).toThrow();
  });

  it("throws on overlapping edits", () => {
    const edits = [
      { start: 0, end: 2, text: "X" },
      { start: 1, end: 3, text: "Y" },
    ];
    expect(() => applyEdits("abcd", edits)).toThrow();
  });
});
